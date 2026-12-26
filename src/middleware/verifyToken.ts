import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthUser {
  email: string;
  name?: string;
  image?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function getOptionalUser(req: Request): AuthUser | null {
  const token = req.cookies?.token;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return null;

  try {
    const decoded = jwt.verify(token, secret) as AuthUser;
    if (!decoded?.email) return null;
    return {
      email: decoded.email,
      name: decoded.name,
      image: decoded.image,
    };
  } catch {
    return null;
  }
}

export const verifyToken = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not configured");
    return res.status(500).json({ message: "Server auth is misconfigured" });
  }

  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }

  try {
    const decoded = jwt.verify(token, secret) as AuthUser;
    if (!decoded?.email) {
      return res.status(401).json({ message: "Unauthorized: Invalid token" });
    }
    req.user = {
      email: decoded.email,
      name: decoded.name,
      image: decoded.image,
    };
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized: Invalid token" });
  }
};
