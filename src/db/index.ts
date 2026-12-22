import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith("postgres://") || url.startsWith("postgresql://")));
}

let cachedDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!isNeonConfigured()) {
    throw new Error(
      "DATABASE_URL is not configured. Set a Neon Postgres connection string in .env."
    );
  }
  if (!cachedDb) {
    const sql = neon(process.env.DATABASE_URL!.trim());
    cachedDb = drizzle(sql, { schema });
  }
  return cachedDb;
}
