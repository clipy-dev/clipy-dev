import Link from "next/link";
import { Rocket, ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("discover") };
}

/**
 * Discover grid. Until real published apps exist, this renders a small set of
 * sample cards so the page communicates the concept (PocketBay's "Discover").
 * Phase 3 will replace `SAMPLES` with a query over published deployments.
 */
const SAMPLES = [
  { name: "Lumen Notes", domain: "lumen.clipy.app", users: 842, retain: 48 },
  { name: "Pixel Invoice", domain: "pixel-invoice.clipy.app", users: 311, retain: 39 },
  { name: "Trailhead", domain: "trailhead.clipy.app", users: 1204, retain: 52 },
  { name: "Quietmail", domain: "quietmail.clipy.app", users: 176, retain: 41 },
];

export default async function DiscoverPage() {
  const t = await getTranslations("discover");

  return (
    <main className="mx-auto max-w-6xl px-6 py-20">
      <section className="text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
          {t("subtitle")}
        </p>
      </section>

      <section className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SAMPLES.map((app) => (
          <div
            key={app.domain}
            className="flex flex-col rounded-xl border border-border p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{app.name}</h2>
              <ExternalLink className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {app.domain}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                {t("online")}
              </span>
            </div>
            <div className="mt-4 flex justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                {app.users.toLocaleString()} {t("users")}
              </span>
              <span>
                {app.retain}% {t("retain")}
              </span>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-16 text-center">
        <Link href="/login" className="inline-block">
          <Button size="lg" className="gap-2">
            <Rocket className="size-4" />
            {t("cta")}
          </Button>
        </Link>
      </section>
    </main>
  );
}
