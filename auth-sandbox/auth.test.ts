import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { createApp } from "./auth.ts";
import { localDatabase } from "./local-db.ts";

test("Better Auth with an isolated PostgreSQL cluster", async t => {
  const { db, close } = await localDatabase();
  t.after(close);
  const baseURL = "https://sandbox.example.test";
  const secret = randomBytes(48).toString("hex");
  const inbox = new Map<string, string>();
  const app = await createApp(db, {
    baseURL,
    secret,
    google: { clientId: "sandbox", clientSecret: "not-a-real-credential" },
    async sendOTP(email, otp) {
      inbox.set(email, otp);
    },
  });
  function post(path: string, body: object, ip = "192.0.2.1", cookie = "") {
    return app.request(`${baseURL}/api/auth/${path}`, {
      method: "POST",
      headers: {
        origin: baseURL,
        "x-real-ip": ip,
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify(body),
    });
  }
  const session = async (cookie: string) => {
    const response = await app.request(`${baseURL}/api/auth/get-session`, {
      headers: { cookie, "x-real-ip": "192.0.2.1" },
    });
    assert.equal(response.status, 200);
    return response.json();
  };
  const send = (email: string, ip?: string) =>
    post("email-otp/send-verification-otp", { email, type: "sign-in" }, ip);
  const login = (email: string, otp: string) =>
    post("sign-in/email-otp", { email, otp });

  await t.test(
    "throttles resends across IPs, consumes OTP once and revokes sessions",
    async () => {
      const email = "one@example.test";
      assert.equal((await send(email)).status, 200);
      const otp = inbox.get(email)!;
      assert.match(otp, /^\d{6}$/);
      assert.equal((await send(email.toUpperCase(), "192.0.2.9")).status, 429);
      const { rows } = await db.query(
        'SELECT value, "expiresAt" FROM verification'
      );
      assert.notEqual(rows[0].value.split(":")[0], otp);
      const lifetime = rows[0].expiresAt.getTime() - Date.now();
      assert.ok(lifetime > 290_000 && lifetime <= 300_000);

      const response = await login(email, otp);
      assert.equal(response.status, 200);
      const header = response.headers.get("set-cookie")!;
      assert.match(header, /HttpOnly/i);
      assert.match(header, /;\s*Secure/i);
      const cookie = header.split(";")[0];
      const data = await session(cookie);
      assert.equal(data.user.email, email);
      assert.equal(data.user.emailVerified, true);
      assert.equal((await login(email, otp)).status, 400);
      assert.equal(
        (await post("sign-out", {}, "192.0.2.1", cookie)).status,
        200
      );
      assert.equal(await session(cookie), null);
    }
  );

  await t.test(
    "rejects the right code after three wrong attempts",
    async () => {
      const email = "two@example.test";
      assert.equal((await send(email)).status, 200);
      const otp = inbox.get(email)!;
      for (let i = 0; i < 3; i++) {
        assert.equal(
          (await login(email, otp === "000000" ? "111111" : "000000")).status,
          400
        );
      }
      assert.equal((await login(email, otp)).status, 403);
    }
  );

  await t.test("limits sends per IP and rejects expired OTPs", async () => {
    const email = "three@example.test";
    assert.equal((await send(email)).status, 200);
    assert.equal((await send("four@example.test")).status, 429);
    assert.ok(!inbox.has("four@example.test"));
    await db.query(
      `UPDATE verification SET "expiresAt" = now() - interval '1 second'`
    );
    assert.equal((await login(email, inbox.get(email)!)).status, 400);
  });

  await t.test(
    "constructs the Google redirect without contacting Google",
    async () => {
      const response = await post("sign-in/social", {
        provider: "google",
        callbackURL: baseURL,
      });
      assert.equal(response.status, 200);
      const url = new URL((await response.json()).url);
      assert.equal(url.hostname, "accounts.google.com");
      assert.equal(
        url.searchParams.get("redirect_uri"),
        `${baseURL}/api/auth/callback/google`
      );
    }
  );

  await t.test(
    "guest access is opt-in; repeated migration preserves users",
    async () => {
      assert.equal((await post("sign-in/anonymous", {})).status, 404);
      assert.equal((await app.request("/api/dev-inbox")).status, 404);
      const guestApp = await createApp(db, { baseURL, secret, guest: true });
      const response = await guestApp.request(
        `${baseURL}/api/auth/sign-in/anonymous`,
        {
          method: "POST",
          headers: {
            origin: baseURL,
            "x-real-ip": "192.0.2.2",
            "content-type": "application/json",
          },
          body: "{}",
        }
      );
      assert.equal(response.status, 200);
      assert.equal((await response.json()).user.isAnonymous, true);
      const { rowCount } = await db.query('SELECT id FROM "user"');
      assert.equal(rowCount, 2);
    }
  );
});
