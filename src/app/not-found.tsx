import Link from "next/link";
import { Rocket } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Rocket className="mb-4 size-8 text-muted-foreground" />
      <h1 className="text-5xl font-bold">404</h1>
      <p className="mt-3 max-w-sm text-muted-foreground">
        This page doesn&apos;t exist. It may have been moved, or the link is
        broken.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/">
          <Button>Back home</Button>
        </Link>
        <Link href="/docs">
          <Button variant="outline">Read the docs</Button>
        </Link>
      </div>
    </main>
  );
}
