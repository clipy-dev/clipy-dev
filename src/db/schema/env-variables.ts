import { sql, relations } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import { prefixedId } from "./_shared";
import { projects } from "./projects";

export const ENVIRONMENT_VALUES = [
  "production",
  "preview",
  "development",
] as const;
export type EnvironmentTarget = (typeof ENVIRONMENT_VALUES)[number];

/**
 * `env_variables` — per-project, per-environment secrets/config.
 */
export const envVariables = sqliteTable(
  "env_variables",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => prefixedId("env")),

    project_id: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),

    key: text("key").notNull(),

    /**
     * SECURITY: `value` holds the AES-256-GCM encrypted ciphertext (see
     * src/lib/crypto.ts). The API layer MUST encrypt before writing and decrypt
     * only when injecting into a build/runtime. Plaintext never touches the DB.
     */
    value: text("value").notNull(),

    environment: text("environment", { enum: ENVIRONMENT_VALUES })
      .notNull()
      .default("production"),

    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (env) => [
    index("env_variables_project_id_idx").on(env.project_id),
    // A key is unique within a project for a given environment.
    unique("env_variables_project_key_env_unique").on(
      env.project_id,
      env.key,
      env.environment,
    ),
  ],
);

// ----------------------------------------------------------------------------
// Relations
// ----------------------------------------------------------------------------
export const envVariablesRelations = relations(envVariables, ({ one }) => ({
  project: one(projects, {
    fields: [envVariables.project_id],
    references: [projects.id],
  }),
}));

// ----------------------------------------------------------------------------
// Zod validation schemas
// ----------------------------------------------------------------------------
export const insertEnvVariableSchema = createInsertSchema(envVariables, {
  key: (s) =>
    s.regex(
      /^[A-Z_][A-Z0-9_]*$/,
      "Env keys must be UPPER_SNAKE_CASE (A-Z, 0-9, underscore).",
    ),
});
export const selectEnvVariableSchema = createSelectSchema(envVariables);

export type EnvVariable = typeof envVariables.$inferSelect;
export type NewEnvVariable = typeof envVariables.$inferInsert;
