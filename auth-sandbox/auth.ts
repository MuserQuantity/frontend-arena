import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { anonymous, emailOTP } from "better-auth/plugins";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import type { Pool } from "pg";

interface Options {
  baseURL: string;
  secret: string;
  google?: { clientId: string; clientSecret: string };
  sendOTP?: (email: string, otp: string) => Promise<void>;
  guest?: boolean;
  demoEmail?: string;
}

export async function createApp(db: Pool, options: Options) {
  const { baseURL, secret, google, sendOTP, guest, demoEmail } = options;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters");
  }
  if (!google && !sendOTP && !guest) {
    throw new Error("Configure Google, Resend or ENABLE_TEST_GUEST=true");
  }

  // Single-replica sandbox: reject resends before Better Auth rotates the OTP.
  const coolingDown = new Set<string>();
  const otp = sendOTP
    ? emailOTP({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 3,
        storeOTP: "hashed",
        sendVerificationOTP: ({ email, otp }) => sendOTP(email, otp),
      })
    : undefined;
  const auth = betterAuth({
    appName: "Arena Auth Sandbox",
    baseURL,
    secret,
    database: db,
    trustedOrigins: [baseURL],
    advanced: {
      cookiePrefix: "arena-sandbox",
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/anonymous": { window: 60, max: 3 },
        "/sign-in/email-otp": { window: 60, max: 10 },
      },
    },
    socialProviders: google ? { google } : {},
    plugins: [...(guest ? [anonymous()] : []), ...(otp ? [otp] : [])],
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path !== "/email-otp/send-verification-otp") return;
        const { email, type } = ctx.body;
        if (
          type !== "sign-in" ||
          typeof email !== "string" ||
          email.length > 254
        ) {
          throw APIError.fromStatus("BAD_REQUEST");
        }
        const key = email.toLowerCase();
        if (demoEmail && key !== demoEmail) {
          throw APIError.fromStatus("BAD_REQUEST");
        }
        if (coolingDown.has(key)) {
          throw APIError.fromStatus("TOO_MANY_REQUESTS");
        }
        coolingDown.add(key);
        setTimeout(() => coolingDown.delete(key), 60_000).unref();
      }),
    },
  });
  const migrations = await getMigrations(auth.options);
  await migrations.runMigrations();

  const app = new Hono();
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        objectSrc: ["'none'"],
      },
      referrerPolicy: "no-referrer",
    })
  );
  app.get("/healthz", async c => {
    await db.query("SELECT 1");
    return c.json({ ok: true });
  });
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });
  app.get("/api/providers", c =>
    c.json({ google: !!google, email: !!sendOTP, guest: !!guest, demoEmail })
  );
  app.use("/api/auth/*", bodyLimit({ maxSize: 16 * 1024 }));
  // Do not expose other plugin endpoints (password reset, email changes, etc.).
  const paths = [
    "get-session",
    "sign-out",
    "error",
    ...(google ? ["sign-in/social", "callback/google"] : []),
    ...(sendOTP
      ? ["email-otp/send-verification-otp", "sign-in/email-otp"]
      : []),
    ...(guest ? ["sign-in/anonymous"] : []),
  ];
  for (const path of paths) {
    app.on(["GET", "POST"], `/api/auth/${path}`, c => auth.handler(c.req.raw));
  }
  app.get("/*", serveStatic({ root: "./public" }));
  return app;
}
