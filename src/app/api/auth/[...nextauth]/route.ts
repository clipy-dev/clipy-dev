import { handlers } from "@/lib/auth";

/**
 * Auth.js (NextAuth v5) catch-all route handler.
 * Exposes /api/auth/* (signin, callback, signout, session, csrf, ...).
 */
export const { GET, POST } = handlers;
