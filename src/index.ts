import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { client } from "./db";
import { getAuth } from "./auth";
import { dynamicImport } from "./lib/dynamicImport";
import studiosRouter from "./routes/studios";
import bookingsRouter from "./routes/bookings";

const app = express();
const port = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

// Basic security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

const allowedOrigins = Array.from(
  new Set(
    [
      process.env.CLIENT_URL?.replace(/\/+$/, "") || "",
      ...(!isProd ? ["http://localhost:3000"] : []),
      ...(process.env.TRUSTED_ORIGINS || "")
        .split(",")
        .map((origin) => origin.trim().replace(/\/+$/, ""))
        .filter(Boolean),
    ].filter(Boolean),
  ),
);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

// Ensure MongoDB is connected before handling any request (serverless-safe)
let isConnected = false;
async function ensureDBConnected() {
  if (!isConnected) {
    try {
      await client.connect();
      isConnected = true;
      console.log("Connected to MongoDB Atlas successfully");
    } catch (error) {
      isConnected = false;
      throw error;
    }
  }
}

app.use(async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDBConnected();
    next();
  } catch (error) {
    console.error("MongoDB connection error:", error);
    res.status(500).json({ message: "Database connection failed" });
  }
});

// Better-Auth handler MUST stay before express.json()
let cachedAuthHandler: ((req: Request, res: Response) => Promise<void>) | null =
  null;

app.all(
  "/api/auth/*splat",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!cachedAuthHandler) {
        const { toNodeHandler } =
          await dynamicImport<typeof import("better-auth/node")>(
            "better-auth/node",
          );
        const auth = await getAuth();
        cachedAuthHandler = toNodeHandler(auth);
      }
      return cachedAuthHandler(req, res);
    } catch (error) {
      next(error);
    }
  },
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

app.get("/", (_req: Request, res: Response) => {
  res.send({ status: "ok", message: "StudioSpace API is running" });
});

// Issue an HTTP-only JWT cookie ONLY after verifying a real Better-Auth session
app.post("/api/jwt", async (req: Request, res: Response) => {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("JWT_SECRET is not configured");
      return res.status(500).json({ message: "Server auth is misconfigured" });
    }

    const { fromNodeHeaders } =
      await dynamicImport<typeof import("better-auth/node")>(
        "better-auth/node",
      );
    const auth = await getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user?.email) {
      return res
        .status(401)
        .json({ message: "Unauthorized: Active session required" });
    }

    const token = jwt.sign(
      {
        email: session.user.email,
        name: session.user.name || "Creator",
        image: session.user.image || "",
      },
      secret,
      { expiresIn: "7d" },
    );

    res.cookie("token", token, cookieOptions).json({ success: true });
  } catch (error) {
    console.error("Error syncing JWT cookie:", error);
    res.status(500).json({ message: "Failed to establish session token" });
  }
});

app.post("/api/logout", (_req: Request, res: Response) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
    })
    .json({ success: true });
});

// Routes
app.use("/api/studios", studiosRouter);
app.use("/api/bookings", bookingsRouter);

// API 404 handler
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ message: "API endpoint not found" });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  void _next;
  console.error("Unhandled server error:", err);
  res.status(500).json({ message: "Internal server error" });
});

// Only run app.listen locally; Vercel handles requests via exported `app`
if (!process.env.VERCEL) {
  ensureDBConnected()
    .then(() => {
      app.listen(port, () => {
        console.log(`Server running on http://localhost:${port}`);
      });
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
    });
}

export default app;
