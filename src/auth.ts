import dotenv from "dotenv";
dotenv.config();

import { db } from "./db";
import { dynamicImport } from "./lib/dynamicImport";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let authInstance: any = null;

export async function getAuth() {
  if (!authInstance) {
    const { betterAuth } =
      await dynamicImport<typeof import("better-auth")>("better-auth");
    const { mongodbAdapter } = await dynamicImport<
      typeof import("better-auth/adapters/mongodb")
    >("better-auth/adapters/mongodb");

    const isProd = process.env.NODE_ENV === "production";
    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

    const extraOrigins = (process.env.TRUSTED_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean);

    const trustedOrigins = Array.from(
      new Set(
        [
          clientUrl,
          process.env.BETTER_AUTH_URL?.replace(/\/+$/, "") || "",
          ...(!isProd ? ["http://localhost:3000", "http://localhost:5000"] : []),
          ...extraOrigins,
        ].filter(Boolean),
      ),
    );

    const hasGoogleOAuth = Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    );

    authInstance = betterAuth({
      database: mongodbAdapter(db),
      // Always use the client proxy URL so OAuth state & session cookies stay first-party
      baseURL: isProd ? clientUrl : "http://localhost:3000",
      secret: process.env.BETTER_AUTH_SECRET,
      emailAndPassword: {
        enabled: true,
      },
      account: {
        storeStateStrategy: "database",
      },
      ...(hasGoogleOAuth
        ? {
            socialProviders: {
              google: {
                clientId: process.env.GOOGLE_CLIENT_ID as string,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
              },
            },
          }
        : {}),
      trustedOrigins,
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
