import { serve } from "@hono/node-server";
import { APIError } from "better-auth/api";
import { Pool } from "pg";
import { Resend } from "resend";
import { createApp } from "./auth.ts";

const env = process.env;
const baseURL =
  env.BETTER_AUTH_URL ||
  (env.RAILWAY_PUBLIC_DOMAIN && `https://${env.RAILWAY_PUBLIC_DOMAIN}`);
if (
  !baseURL ||
  new URL(baseURL).origin !== baseURL ||
  !baseURL.startsWith("https://")
) {
  throw new Error(
    "Provide an HTTPS origin without a trailing slash as BETTER_AUTH_URL"
  );
}
if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!!env.GOOGLE_CLIENT_ID !== !!env.GOOGLE_CLIENT_SECRET) {
  throw new Error("Configure both Google OAuth credentials");
}
if (!!env.RESEND_API_KEY !== !!env.RESEND_FROM) {
  throw new Error("Configure both RESEND_API_KEY and RESEND_FROM");
}

const resend = env.RESEND_API_KEY && new Resend(env.RESEND_API_KEY);
const db = new Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 10_000,
});
const app = await createApp(db, {
  baseURL,
  secret: env.BETTER_AUTH_SECRET ?? "",
  guest: env.ENABLE_TEST_GUEST === "true",
  google: env.GOOGLE_CLIENT_ID
    ? {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET!,
      }
    : undefined,
  sendOTP: resend
    ? async (email, otp) => {
        const { error } = await resend.emails.send({
          from: env.RESEND_FROM!,
          to: email,
          subject: "Frontend Arena 测试登录验证码",
          text: `你的登录验证码为 ${otp}，5 分钟内有效。请勿转发。如非本人操作，请忽略。`,
        });
        if (error) {
          throw APIError.fromStatus("BAD_GATEWAY", {
            message: "Email delivery failed",
          });
        }
      }
    : undefined,
});

const server = serve({ fetch: app.fetch, port: Number(env.PORT || 8080) });
process.once("SIGTERM", () => server.close(() => db.end()));
