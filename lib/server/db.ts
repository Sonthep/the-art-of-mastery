import "server-only";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/lib/db/schema";
import { getEnv } from "./env";

export type DB = ReturnType<typeof createDb>;

function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}

/** Drizzle client bound to the D1 database. Drizzle uses prepared statements for every query. */
export function getDb(): DB {
  return createDb(getEnv().DB);
}

export { schema };
