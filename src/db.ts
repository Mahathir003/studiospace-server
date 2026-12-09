import dns from "node:dns";
import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

// Bypass local ISP DNS SRV blocks locally only; use default resolvers in production
if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const uri = (process.env.MONGODB_URI || "").trim();

export const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

export const db = client.db(process.env.DB_NAME || "studiospaceDB");
export const studiosCollection = db.collection("studios");
export const bookingsCollection = db.collection("bookings");
export const wishlistsCollection = db.collection("wishlists");
