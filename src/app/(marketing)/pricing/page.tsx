import Link from "next/link";
import { Check, Rocket, Github } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";

const REPO_URL = "https://github.com/clipy-dev/clipy-dev";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("pricing") };
}

export default async function PricingPage() {
  const t = await getTranslations("pricing");
  const features = t("features").split("|");

  return (
    <main className="relative mx-auto max-w-4xl px-6 py-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 hero-glow" />

      <section className="relative text-center animate-fade-up">
        <span className="inline-flex rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          {t("badge")}
        </span>
        <h1 className="mt-5 text-balance text-5xl font-semibold tracking-tight">
          {t("title")}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          {t("subtitle")}
        </p>
      </section>

      {/* The one and only plan */}
      <section className="relative mx-auto mt-14 max-w-md animate-fade-up-slow">
        <div className="glass rounded-3xl border border-border p-8 shadow-xl">
          <h2 className="text-lg font-medium text-muted-foreground">
            {t("planName")}
          </h2>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-6xl font-semibold tracking-tight">
              {t("planPrice")}
            </span>
            <span className="text-muted-foreground">/ {t("planPeriod")}</span>
          </div>
          <ul className="mt-8 space-y-3">
            {features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-brand" />
                {f}
              </li>
            ))}
          </ul>
          <Link href="/login" className="mt-8 block">
            <Button size="lg" className="w-full gap-2">
              <Rocket className="size-4" />
              {t("cta")}
            </Button>
          </Link>
        </div>
      </section>

      {/* Open source */}
      <section className="relative mt-20 rounded-3xl border border-border p-10 text-center">
        <Github className="mx-auto size-8" />
        <h2 className="mt-4 text-3xl font-semibold tracking-tight">
          {t("ossTitle")}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          {t("ossBody")}
        </p>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block"
        >
          <Button variant="outline" size="lg" className="gap-2">
            <Github className="size-4" />
            {t("ossCta")}
          </Button>
        </a>
      </section>
    </main>
  );
}
