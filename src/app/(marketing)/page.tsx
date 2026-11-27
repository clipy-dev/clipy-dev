import Link from "next/link";
import { Rocket, Github, UploadCloud, Globe, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-6">
      {/* Nav */}
      <header className="flex items-center justify-between py-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Rocket className="size-5" />
          Clipy.dev
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/docs">
            <Button variant="ghost" size="sm">
              Docs
            </Button>
          </Link>
          <Link href="/pricing">
            <Button variant="ghost" size="sm">
              Pricing
            </Button>
          </Link>
          <Link href="/login">
            <Button size="sm">Sign in</Button>
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="flex flex-1 flex-col items-center justify-center py-24 text-center">
        <span className="mb-4 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          Static sites &amp; dynamic apps · now in beta
        </span>
        <h1 className="max-w-3xl text-balance text-5xl font-bold tracking-tight sm:text-6xl">
          Ship your site in seconds, not hours.
        </h1>
        <p className="mt-6 max-w-xl text-balance text-lg text-muted-foreground">
          Drag-and-drop a ZIP or connect a GitHub repo. Clipy.dev builds,
          deploys and serves it on a lightning-fast edge network with a free
          subdomain and automatic HTTPS.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg" className="gap-2">
              <Rocket className="size-4" />
              Start deploying
            </Button>
          </Link>
          <Link href="/docs">
            <Button size="lg" variant="outline">
              Read the docs
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-6 pb-24 sm:grid-cols-3">
        <Feature
          icon={<UploadCloud className="size-5" />}
          title="Instant ZIP uploads"
          body="Drop a folder as a ZIP and we serve it globally in seconds — no build config required."
        />
        <Feature
          icon={<Github className="size-5" />}
          title="GitHub auto-deploy"
          body="Every push to your production branch triggers a fresh, verified deployment."
        />
        <Feature
          icon={<Globe className="size-5" />}
          title="Subdomains & custom domains"
          body="A free name.clipy.dev out of the box, with one-click custom domains and HTTPS."
        />
      </section>

      <footer className="flex items-center justify-between border-t border-border py-8 text-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          <Zap className="size-4" /> Clipy.dev
        </span>
        <div className="flex gap-4">
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/terms">Terms</Link>
        </div>
      </footer>
    </main>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-border p-6">
      <div className="mb-3 inline-flex rounded-md bg-secondary p-2">{icon}</div>
      <h3 className="mb-1 font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
