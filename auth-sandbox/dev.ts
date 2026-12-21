import { randomBytes } from "node:crypto";
import { serve } from "@hono/node-server";
import { createApp } from "./auth.ts";
import { localDatabase } from "./local-db.ts";

const port = 3100;
const hostname = "127.0.0.1";
const baseURL = `http://${hostname}:${port}`;
const { db, close } = await localDatabase();
let message: { otp: string; expires: number } | undefined;
const app = await createApp(db, {
  baseURL,
  secret:
    process.env.BETTER_AUTH_SECRET || randomBytes(48).toString("base64url"),
  demoEmail: "demo@example.test",
  async sendOTP(_email, otp) {
    message = { otp, expires: Date.now() + 300_000 };
  },
}).catch(async error => {
  await close();
  throw error;
});
// Loopback only. This entry point and the local inbox are not in the image.
app.get("/api/dev-inbox", c => {
  if (c.req.header("host") !== `${hostname}:${port}`) return c.notFound();
  return c.json({
    otp: message && message.expires > Date.now() ? message.otp : null,
  });
});
const server = serve({ hostname, port, fetch: app.fetch }, () => {
  console.log(`Local test inbox and sign-in: ${baseURL}`);
});
server.once("error", async error => {
  await close();
  throw error;
});
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close(() => db.end()));
}
