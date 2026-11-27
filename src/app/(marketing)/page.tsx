import Link from "next/link";
import { Rocket, Github, UploadCloud, Globe, Zap, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center py-24 text-center">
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
      <section className="grid gap-6 pb-16 sm:grid-cols-2 lg:grid-cols-4">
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
          title="Subdomains & domains"
          body="A free name.clipy.dev out of the box, with one-click custom domains and HTTPS."
        />
        <Feature
          icon={<ShieldCheck className="size-5" />}
          title="Secure by default"
          body="Encrypted secrets, signed webhooks and isolated builds — enterprise-grade from day one."
        />
      </section>

      {/* CTA */}
      <section className="mb-24 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
        <Zap className="mx-auto mb-3 size-6" />
        <h2 className="text-2xl font-semibold">Deploy your first site today</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Free to start. No credit card required.
        </p>
        <Link href="/login" className="mt-6 inline-block">
          <Button size="lg">Get started free</Button>
        </Link>
      </section>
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
