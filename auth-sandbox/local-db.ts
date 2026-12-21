import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp } from "node:fs/promises";
import { resolve } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { Pool } from "pg";

// Dev and tests each get a fresh cluster, never the configured DATABASE_URL.
export async function localDatabase() {
  await mkdir("tmp", { recursive: true });
  const dir = await mkdtemp(resolve("tmp/pg-"));
  const password = randomBytes(24).toString("hex");
  const postgres = new EmbeddedPostgres({
    databaseDir: dir,
    password,
    persistent: false,
    authMethod: "scram-sha-256",
    postgresFlags: ["-h", "", "-k", dir],
    autoRehydrateSymlinks: true,
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  const db = new Pool({
    host: dir,
    user: "postgres",
    database: "postgres",
    password,
  });
  return {
    db,
    async close() {
      await db.end();
      await postgres.stop();
    },
  };
}
