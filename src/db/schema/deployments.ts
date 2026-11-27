import { sql, relations } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import { prefixedId } from "./_shared";
import { projects } from "./projects";

export const DEPLOYMENT_STATUS_VALUES = [
  "queued",
  "building",
  "ready",
  "error",
  "canceled",
] as const;
export type DeploymentStatus = (typeof DEPLOYMENT_STATUS_VALUES)[number];

export const DEPLOYMENT_SOURCE_VALUES = [
  "github_webhook",
  "cli_upload",
  "manual_zip",
] as const;
export type DeploymentSource = (typeof DEPLOYMENT_SOURCE_VALUES)[number];

/**
 * `deployments` — an immutable record of one build/publish attempt for a project.
 */
export const deployments = sqliteTable(
  "deployments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => prefixedId("dep")),

    project_id: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),

    status: text("status", { enum: DEPLOYMENT_STATUS_VALUES })
      .notNull()
      .default("queued"),

    source_type: text("source_type", {
      enum: DEPLOYMENT_SOURCE_VALUES,
    }).notNull(),

    /** Commit SHA, present for github_webhook / cli_upload from a repo. */
    commit_hash: text("commit_hash"),
    commit_message: text("commit_message"),

    /** Location of build logs in object storage (R2/S3 key or signed URL). */
    build_logs_url: text("build_logs_url"),

    /** Where the built artifact / container image lives: `<project>/<deploy>`. */
    storage_path: text("storage_path"),

    /** Build duration in milliseconds (null until finished). */
    duration_ms: integer("duration_ms"),

    /** Short error message when status === "error". */
    error_message: text("error_message"),

    created_at: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (deployment) => [
    index("deployments_project_id_idx").on(deployment.project_id),
    index("deployments_status_idx").on(deployment.status),
    index("deployments_created_at_idx").on(deployment.created_at),
  ],
);

// ----------------------------------------------------------------------------
// Relations
// ----------------------------------------------------------------------------
export const deploymentsRelations = relations(deployments, ({ one }) => ({
  project: one(projects, {
    fields: [deployments.project_id],
    references: [projects.id],
  }),
}));

// ----------------------------------------------------------------------------
// Zod validation schemas
// ----------------------------------------------------------------------------
export const insertDeploymentSchema = createInsertSchema(deployments);
export const selectDeploymentSchema = createSelectSchema(deployments);

export type Deployment = typeof deployments.$inferSelect;
export type NewDeployment = typeof deployments.$inferInsert;
