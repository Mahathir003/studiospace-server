import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";
import { client } from "./db";
import { auth } from "./auth";
import studiosRouter from "./routes/studios";
import bookingsRouter from "./routes/bookings";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: [process.env.CLIENT_URL || "http://localhost:3000"],
    credentials: true,
  }),
);

app.all("/api/auth/*splat", toNodeHandler(auth));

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

async function bootstrap() {
  try {
    await client.connect();
    console.log("Connected to MongoDB Atlas successfully");

    app.get("/", (_req: Request, res: Response) => {
      res.send({ status: "ok", message: "StudioSpace API is running" });
    });

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
  }
}

bootstrap();
