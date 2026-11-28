import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * TEMPORARY diagnostic route. Reports ONLY presence/length of auth-related env
 * vars — never their values — so we can confirm what the runtime actually sees.
 * Delete after debugging.
 */
export function GET() {
  const probe = (v: string | undefined) => ({
    present: typeof v === "string" && v.length > 0,
    length: (v ?? "").length,
  });

  return NextResponse.json({
    GITHUB_ID: probe(process.env.GITHUB_ID),
    GITHUB_SECRET: probe(process.env.GITHUB_SECRET),
    AUTH_SECRET: probe(process.env.AUTH_SECRET),
    EMAIL_SERVER_HOST: probe(process.env.EMAIL_SERVER_HOST),
    EMAIL_SERVER_PORT: probe(process.env.EMAIL_SERVER_PORT),
    EMAIL_FROM: probe(process.env.EMAIL_FROM),
    NEXTAUTH_URL: probe(process.env.NEXTAUTH_URL),
    AUTH_URL: probe(process.env.AUTH_URL),
    SKIP_ENV_VALIDATION: probe(process.env.SKIP_ENV_VALIDATION),
    VERCEL_ENV: process.env.VERCEL_ENV ?? null,
  });
}
