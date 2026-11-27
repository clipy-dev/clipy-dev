import Link from "next/link";
import { redirect } from "next/navigation";
import { Github, Mail, Rocket } from "lucide-react";

import { auth, signIn } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  // Already signed in? Go straight to the dashboard.
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-xl border border-border p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Rocket className="mb-3 size-7" />
          <h1 className="text-xl font-semibold">Welcome to Clipy.dev</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to deploy and manage your projects.
          </p>
        </div>

        {/* GitHub OAuth */}
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/dashboard" });
          }}
        >
          <Button type="submit" className="w-full gap-2">
            <Github className="size-4" />
            Continue with GitHub
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          OR
          <span className="h-px flex-1 bg-border" />
        </div>

        {/* Email magic link */}
        <form
          action={async (formData: FormData) => {
            "use server";
            const email = String(formData.get("email") ?? "");
            await signIn("nodemailer", { email, redirectTo: "/dashboard" });
          }}
          className="space-y-3"
        >
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
          <Button type="submit" variant="outline" className="w-full gap-2">
            <Mail className="size-4" />
            Email me a magic link
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          By continuing you agree to our{" "}
          <Link href="/legal/terms" className="underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/legal/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
