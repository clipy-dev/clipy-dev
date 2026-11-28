import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata = { title: "Check your email" };

export default function VerifyRequestPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-xl border border-border p-8 text-center">
        <MailCheck className="mx-auto mb-3 size-7" />
        <h1 className="text-xl font-semibold">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A sign-in link has been sent to your email address. Open it on this
          device to finish signing in. The link expires shortly and can be used
          once.
        </p>
        <div className="mt-6">
          <Link href="/login">
            <Button variant="outline" className="w-full">
              Back to sign in
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
