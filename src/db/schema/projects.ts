import { sql, relations } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

import { prefixedId } from "./_shared";
import { users } from "./auth";
import { deployments } from "./deployments";
import { envVariables } from "./env-variables";

/**
 * Supported framework presets. `static` means a plain HTML/CSS/JS bundle served
 * straight from object storage; the others imply a build step.
 */
export const FRAMEWORK_VALUES = [
  "nextjs",
  "react",
  "vue",
  "svelte",
  "astro",
  "static",
  "node",
] as const;
export type Framework = (typeof FRAMEWORK_VALUES)[number];

/**
 * `projects` — a deployable unit owned by a user, served at a subdomain and/or
 * a custom domain.
 */
export const projects = sqliteTable(
  "projects",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => prefixedId("prj")),

    user_id: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    name: text("name").notNull(),

    /** Clipy-issued subdomain, e.g. "my-app" -> my-app.clipy.dev */
    subdomain: text("subdomain").notNull().unique(),

    /** User-attached custom domain, e.g. "example.com". Nullable, unique. */
    custom_domain: text("custom_domain").unique(),

    framework: text("framework", { enum: FRAMEWORK_VALUES })
      .notNull()
      .default("static"),

    build_command: text("build_command"),
    output_directory: text("output_directory"),

    /** GitHub repo linkage (populated once a repo is connected). */
    github_repo_id: integer("github_repo_id"),
    github_repo_full_name: text("github_repo_full_name"),
    production_branch: text("production_branch").notNull().default("main"),

    /**
     * Pointer to the storage path of the deployment currently serving
     * production traffic (format: `<project_id>/<deployment_id>`).
     */
    current_deployment_path: text("current_deployment_path"),

    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updated_at: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  },
  (project) => [
    index("projects_user_id_idx").on(project.user_id),
    index("projects_subdomain_idx").on(project.subdomain),
    index("projects_custom_domain_idx").on(project.custom_domain),
    index("projects_github_repo_id_idx").on(project.github_repo_id),
  ],
);

// ----------------------------------------------------------------------------
// Relations
// ----------------------------------------------------------------------------
export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.user_id],
    references: [users.id],
  }),
  deployments: many(deployments),
  envVariables: many(envVariables),
}));

// ----------------------------------------------------------------------------
// Zod validation schemas
// ----------------------------------------------------------------------------
export const selectProjectSchema = createSelectSchema(projects);

/**
 * Insert schema with stricter client-facing rules than the raw column types:
 * subdomains are DNS-label-safe, lowercase, 3-63 chars.
 */
export const insertProjectSchema = createInsertSchema(projects, {
  name: (s) => s.min(1).max(100),
  subdomain: () =>
    z
      .string()
      .min(3)
      .max(63)
      .regex(
        /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
        "Subdomain must be lowercase alphanumeric with optional internal hyphens.",
      ),
  custom_domain: () =>
    z
      .string()
      .regex(
        /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/i,
        "Invalid custom domain.",
      )
      .optional()
      .nullable(),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
