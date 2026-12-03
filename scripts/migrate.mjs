import { neon } from "@neondatabase/serverless";
import { runMigrations } from "../db/migrations.mjs";

if (!process.env.DATABASE_URL) {
  console.warn("[migrate] DATABASE_URL not set; skipping migrations (they also run lazily at runtime).");
  process.exit(0);
}

const sql = neon(process.env.DATABASE_URL);
const ran = await runMigrations(sql);
console.log(ran.length ? `[migrate] applied: ${ran.join(", ")}` : "[migrate] schema up to date");
