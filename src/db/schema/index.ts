/**
 * Barrel export for the full Drizzle schema.
 *
 * `src/db/index.ts` passes this module to `drizzle(client, { schema })`, which
 * wires up the relational query API (db.query.*). drizzle-kit also points at
 * this file for migration generation.
 */
export * from "./auth";
export * from "./projects";
export * from "./deployments";
export * from "./env-variables";
export * from "./_shared";
