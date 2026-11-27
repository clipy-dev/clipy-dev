import { sql, relations } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import type { AdapterAccountType } from "next-auth/adapters";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import { uuid } from "./_shared";
import { projects } from "./projects";

/**
 * Plan tiers available on Clipy.dev.
 */
export const PLAN_VALUES = ["hobby", "pro", "enterprise"] as const;
export type Plan = (typeof PLAN_VALUES)[number];

/**
 * `users` — Auth.js compatible core identity table plus Clipy-specific columns.
 *
 * Column names are kept in Auth.js canonical form (e.g. `emailVerified`) so the
 * Drizzle adapter maps cleanly, while the SQL table name is `user`.
 */
export const users = sqliteTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => uuid()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),

  /**
   * GitHub App installation access token.
   *
   * SECURITY: This token grants repo access on behalf of the user. It MUST be
   * encrypted at the application layer using AES-256-GCM (see src/lib/crypto.ts)
   * BEFORE being written here, and decrypted only transiently in memory when a
   * deployment needs to clone/fetch. Never log or return this value to clients.
   */
  github_token: text("github_token"),

  plan: text("plan", { enum: PLAN_VALUES }).notNull().default("hobby"),

  created_at: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/**
 * `accounts` — linked OAuth / provider accounts (Auth.js standard shape).
 */
export const accounts = sqliteTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
    index("account_user_id_idx").on(account.userId),
  ],
);

/**
 * `sessions` — database sessions (Auth.js standard shape).
 */
export const sessions = sqliteTable(
  "session",
  {
    sessionToken: text("sessionToken").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (session) => [index("session_user_id_idx").on(session.userId)],
);

/**
 * `verificationTokens` — Magic Link / email verification tokens.
 */
export const verificationTokens = sqliteTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })],
);

// ----------------------------------------------------------------------------
// Relations
// ----------------------------------------------------------------------------
export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  projects: many(projects),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Zod validation schemas
// ----------------------------------------------------------------------------
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
