import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";

import { env } from "@/env.mjs";
import * as schema from "./schema";

/**
 * Turso (libSQL) client + Drizzle instance.
 *
 * In development Next.js hot-reloads modules, which would otherwise open a new
 * libSQL connection on every reload and exhaust the pool. We cache the client
 * on `globalThis` so a single connection is reused across HMR cycles.
 */
const globalForDb = globalThis as unknown as {
  __clipyLibsqlClient?: Client;
};

function createLibsqlClient(): Client {
  return createClient({
    url: env.TURSO_DATABASE_URL,
    // authToken is only required for remote Turso, not for local `file:` DBs.
    authToken: env.TURSO_AUTH_TOKEN,
  });
}

export const client: Client =
  globalForDb.__clipyLibsqlClient ?? createLibsqlClient();

if (env.NODE_ENV !== "production") {
  globalForDb.__clipyLibsqlClient = client;
}

export const db: LibSQLDatabase<typeof schema> = drizzle(client, {
  schema,
  logger: env.NODE_ENV === "development",
});

export { schema };
export type Database = typeof db;
