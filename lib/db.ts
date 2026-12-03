import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { runMigrations } from "@/db/migrations.mjs";

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<unknown> | null = null;

export async function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not configured");
    client = neon(url);
  }
  if (!ready) {
    ready = runMigrations(client).catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return client;
}
