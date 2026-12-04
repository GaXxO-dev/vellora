import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

/** Callers supply the Worker binding; no process-global or remote connection is created. */
export function createDatabase(binding: D1Database) {
  return drizzle(binding, { schema });
}

export type Database = ReturnType<typeof createDatabase>;
