import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

export function createDb(databaseUrl: string) {
  if (databaseUrl.includes("neon.tech") || databaseUrl.includes("http")) {
    const sql = neon(databaseUrl);
    return drizzleNeon(sql, { schema });
  } else {
    const queryClient = postgres(databaseUrl, { max: 5 });
    return drizzlePostgres(queryClient, { schema });
  }
}

export type Database = ReturnType<typeof createDb>;
