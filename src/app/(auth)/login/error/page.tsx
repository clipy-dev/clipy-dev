import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "Sign-in error" };

type ErrorInfo = { title: string; detail: string };

const DEFAULT: ErrorInfo = {
  title: "Something went wrong",
  detail: "We couldn't sign you in. Please try again.",
};

/** Human-friendly copy for the error codes Auth.js can emit. */
const MESSAGES: Record<string, ErrorInfo> = {
  Configuration: {
    title: "Server configuration problem",
    detail:
      "The authentication server isn't configured correctly. This is on our side — please try again in a moment.",
  },
  AccessDenied: {
    title: "Access denied",
    detail:
      "You don't have permission to sign in, or you cancelled the authorization.",
  },
  Verification: {
    title: "Link expired",
    detail:
      "That sign-in link has expired or has already been used. Request a new one.",
  },
  OAuthSignin: {
    title: "Couldn't start sign-in",
    detail: "We couldn't begin the OAuth flow. Please try again.",
  },
  OAuthCallback: {
    title: "Sign-in didn't complete",
    detail:
      "Something went wrong while finishing sign-in. If you were mid-flow during a change, just try again from the start.",
  },
  OAuthAccountNotLinked: {
    title: "Account already exists",
    detail:
      "An account with this email already exists using a different sign-in method.",
  },
};

export default async function LoginErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const info: ErrorInfo = (error ? MESSAGES[error] : undefined) ?? DEFAULT;

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-xl border border-border p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 size-7 text-red-500" />
        <h1 className="text-xl font-semibold">{info.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{info.detail}</p>
        {error && (
          <p className="mt-3 text-xs text-muted-foreground">
            Error code: <code className="font-mono">{error}</code>
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/login">
            <Button className="w-full">Try signing in again</Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" className="w-full">
              Back home
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
