import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { client } from "./db";
import { getAuth } from "./auth";
import studiosRouter from "./routes/studios";
import bookingsRouter from "./routes/bookings";

const app = express();
const port = process.env.PORT || 5000;

// Preserve native runtime ESM import() in CommonJS TypeScript output
const dynamicImport = new Function("specifier", "return import(specifier)") as <
  T,
>(
  specifier: string,
) => Promise<T>;

app.use(
  cors({
    origin: ["http://localhost:3000", process.env.CLIENT_URL || ""].filter(
      Boolean,
    ),
    credentials: true,
  }),
);

// Ensure MongoDB is connected before handling any request (serverless-safe)
let isConnected = false;
async function ensureDBConnected() {
  if (!isConnected) {
    await client.connect();
    isConnected = true;
    console.log("Connected to MongoDB Atlas successfully");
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

app.use(express.json());
app.use(cookieParser());

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (process.env.NODE_ENV === "production" ? "none" : "lax") as
    | "none"
    | "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

app.get("/", (_req: Request, res: Response) => {
  res.send({ status: "ok", message: "StudioSpace API is running" });
});

app.post("/api/jwt", (req: Request, res: Response) => {
  const { email, name } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const token = jwt.sign({ email, name }, process.env.JWT_SECRET as string, {
    expiresIn: "7d",
  });

  res.cookie("token", token, cookieOptions).json({ success: true });
});

app.post("/api/logout", (_req: Request, res: Response) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    })
    .json({ success: true });
});

// Routes
app.use("/api/studios", studiosRouter);
app.use("/api/bookings", bookingsRouter);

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
