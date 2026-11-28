import NextAuth, { type DefaultSession } from "next-auth";
import GitHub from "next-auth/providers/github";
import Nodemailer from "next-auth/providers/nodemailer";
import { DrizzleAdapter } from "@auth/drizzle-adapter";

import { env } from "@/env.mjs";
import { db } from "@/db";
import {
  users,
  accounts,
  sessions,
  verificationTokens,
  type Plan,
} from "@/db/schema";

/**
 * Module augmentation so `session.user.id` and `session.user.plan` are fully
 * typed everywhere `auth()` is consumed.
 */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      plan: Plan;
    } & DefaultSession["user"];
  }
}

/**
 * Auth.js (NextAuth v5) configuration for Clipy.dev.
 *
 * - Drizzle adapter bound to the Turso-backed schema.
 * - Database session strategy (sessions persisted in Turso).
 * - Providers: GitHub OAuth + Email (Magic Link via SMTP / Nodemailer).
 */
export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  secret: env.AUTH_SECRET,
  session: {
    strategy: "database",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify",
    error: "/login/error",
  },
  providers: [
    GitHub({
      clientId: env.GITHUB_ID,
      clientSecret: env.GITHUB_SECRET,
      // GitHub now returns an RFC 9207 `iss` parameter on the callback. Declare
      // the expected issuer so oauth4webapi validates it instead of falling back
      // to the "https://authjs.dev" placeholder (which fails with
      // CallbackRouteError: unexpected "iss" response parameter value).
      issuer: "https://github.com/login/oauth",
      // Request repo + email scopes so we can later wire webhooks/deploys.
      authorization: {
        params: { scope: "read:user user:email repo" },
      },
      allowDangerousEmailAccountLinking: true,
    }),
    Nodemailer({
      server: {
        host: env.EMAIL_SERVER_HOST,
        port: env.EMAIL_SERVER_PORT,
        auth: {
          user: env.EMAIL_SERVER_USER,
          pass: env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: env.EMAIL_FROM,
    }),
  ],
  callbacks: {
    /**
     * With the database strategy, `user` is the full adapter row (including our
     * custom `plan` column). Surface `id` and `plan` onto the session so server
     * components and route handlers can authorize without an extra query.
     */
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        // `plan` is present on the adapter user because it's a column on `users`.
        session.user.plan = (user as { plan?: Plan }).plan ?? "hobby";
      }
      return session;
    },
  },
});
