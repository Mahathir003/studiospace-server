import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI as string;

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
