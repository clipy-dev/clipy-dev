import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Strongly-typed, validated environment variables for Clipy.dev.
 *
 * - `server`     : only available on the server (never shipped to the client).
 * - `client`     : must be prefixed with NEXT_PUBLIC_ and are exposed to the browser.
 * - `runtimeEnv` : maps each key to the actual process.env value (Next.js edge-safe).
 *
 * Importing this module anywhere (including next.config.mjs & drizzle.config.ts)
 * guarantees the app fails fast at build time if a required variable is missing
 * or malformed, instead of blowing up at runtime in production.
 */
export const env = createEnv({
  server: {
    // --- Database (Turso / libSQL) ---
    TURSO_DATABASE_URL: z
      .string()
      .min(1, "TURSO_DATABASE_URL is required")
      .refine(
        (v) =>
          v.startsWith("libsql://") ||
          v.startsWith("file:") ||
          v.startsWith("http://") ||
          v.startsWith("https://"),
        "TURSO_DATABASE_URL must start with libsql://, file:, http:// or https://",
      ),
    // Optional for local `file:` databases, required for remote Turso.
    TURSO_AUTH_TOKEN: z.string().optional(),

    // --- Auth.js ---
    AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
    AUTH_URL: z.string().url().optional(),
    GITHUB_ID: z.string().min(1, "GITHUB_ID is required"),
    GITHUB_SECRET: z.string().min(1, "GITHUB_SECRET is required"),

    // --- Email (Magic Link) ---
    EMAIL_SERVER_HOST: z.string().min(1),
    EMAIL_SERVER_PORT: z.coerce.number().int().positive().default(465),
    EMAIL_SERVER_USER: z.string().min(1),
    EMAIL_SERVER_PASSWORD: z.string().min(1),
    EMAIL_FROM: z.string().min(1),

    // --- Encryption (AES-256-GCM): 32 bytes expressed as 64 hex chars ---
    ENCRYPTION_KEY: z
      .string()
      .regex(
        /^[0-9a-fA-F]{64}$/,
        "ENCRYPTION_KEY must be a 64-character hex string (32 bytes). Generate: openssl rand -hex 32",
      ),

    // --- Object storage (Supabase Storage, server-side service_role) ---
    SUPABASE_URL: z.string().url(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
    STORAGE_BUCKET: z.string().min(1).default("clipy-deployments"),

    // --- GitHub Webhook ---
    GITHUB_WEBHOOK_SECRET: z.string().min(1, "GITHUB_WEBHOOK_SECRET is required"),

    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },
  client: {
    NEXT_PUBLIC_ROOT_DOMAIN: z.string().min(1).default("clipy.dev"),
    NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  },
  runtimeEnv: {
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_URL: process.env.AUTH_URL,
    GITHUB_ID: process.env.GITHUB_ID,
    GITHUB_SECRET: process.env.GITHUB_SECRET,
    EMAIL_SERVER_HOST: process.env.EMAIL_SERVER_HOST,
    EMAIL_SERVER_PORT: process.env.EMAIL_SERVER_PORT,
    EMAIL_SERVER_USER: process.env.EMAIL_SERVER_USER,
    EMAIL_SERVER_PASSWORD: process.env.EMAIL_SERVER_PASSWORD,
    EMAIL_FROM: process.env.EMAIL_FROM,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    STORAGE_BUCKET: process.env.STORAGE_BUCKET,
    GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_ROOT_DOMAIN: process.env.NEXT_PUBLIC_ROOT_DOMAIN,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  // Skip validation during linting / Docker builds where env is intentionally absent.
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
