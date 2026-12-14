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

    const clientUrl =
      process.env.CLIENT_URL || "https://studiospace-client-blush.vercel.app";
    const isProd = process.env.NODE_ENV === "production";

    authInstance = betterAuth({
      database: mongodbAdapter(db),
      baseURL: isProd ? clientUrl : "http://localhost:3000",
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
        "http://localhost:5000",
        "https://studiospace-client-blush.vercel.app",
        "https://studiospace-server-weld.vercel.app",
        clientUrl,
      ].filter(Boolean),
      onAPIError: {
        errorURL: `${clientUrl}/login`,
      },
      advanced: {
        useSecureCookies: isProd,
        defaultCookieAttributes: {
          sameSite: "lax",
          secure: isProd,
        },
      },
    });
  }

  return authInstance;
}
