import dotenv from "dotenv";
dotenv.config();

import { db } from "./db";

// Preserve native runtime ESM import() in CommonJS TypeScript output
const dynamicImport = new Function("specifier", "return import(specifier)") as <
  T,
>(
  specifier: string,
) => Promise<T>;

let authInstance: any = null;

export async function getAuth() {
  if (!authInstance) {
    const { betterAuth } =
      await dynamicImport<typeof import("better-auth")>("better-auth");
    const { mongodbAdapter } = await dynamicImport<
      typeof import("better-auth/adapters/mongodb")
    >("better-auth/adapters/mongodb");

    authInstance = betterAuth({
      database: mongodbAdapter(db),
      baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
      secret: process.env.BETTER_AUTH_SECRET,
      emailAndPassword: {
        enabled: true,
      },
      account: {
        storeStateStrategy: "database",
      },
      socialProviders: {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      },
      trustedOrigins: [
        "http://localhost:3000",
        "https://studiospace-client-blush.vercel.app",
        process.env.CLIENT_URL || "",
      ].filter(Boolean),
      advanced: {
        useSecureCookies: process.env.NODE_ENV === "production",
        defaultCookieAttributes: {
          sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
          secure: process.env.NODE_ENV === "production",
        },
      },
    });
  }

  return authInstance;
}
