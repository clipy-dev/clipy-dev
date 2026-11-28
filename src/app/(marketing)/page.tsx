import Link from "next/link";
import { Rocket, ScanSearch, Hammer, Globe, ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const t = await getTranslations("home");
  const tools = t("tools.items").split(",");

  return (
    <main className="mx-auto max-w-6xl px-6">
      {/* Hero */}
      <section className="relative flex flex-col items-center justify-center py-32 text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] hero-glow" />
        <span className="mb-6 animate-fade-up rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          {t("hero.badge")}
        </span>
        <h1 className="max-w-4xl animate-fade-up text-balance text-5xl font-semibold tracking-tight sm:text-7xl">
          {t("hero.title")}
        </h1>
        <p className="mt-6 max-w-2xl animate-fade-up-slow text-balance text-lg text-muted-foreground sm:text-xl">
          {t("hero.subtitle")}
        </p>
        <div className="mt-10 flex animate-fade-up-slow flex-wrap items-center justify-center gap-3">
          <Link href="/deploy">
            <Button size="lg" className="gap-2">
              <Rocket className="size-4" />
              {t("hero.ctaPrimary")}
            </Button>
          </Link>
          <Link href="/docs">
            <Button size="lg" variant="outline">
              {t("hero.ctaSecondary")}
            </Button>
          </Link>
        </div>
      </section>

      {/* Tools — keep yours */}
      <section className="border-t border-border py-20 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">
          {t("tools.title")}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          {t("tools.subtitle")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {tools.map((tool) => (
            <span
              key={tool}
              className="rounded-full border border-border bg-secondary/40 px-4 py-1.5 text-sm"
            >
              {tool}
            </span>
          ))}
        </div>
      </section>

      {/* Automated — three steps */}
      <section className="border-t border-border py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">
            {t("automated.title")}
          </h2>
          <p className="mt-3 text-muted-foreground">{t("automated.subtitle")}</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Step
            icon={<ScanSearch className="size-5" />}
            step="01"
            title={t("automated.step1Title")}
            body={t("automated.step1Body")}
          />
          <Step
            icon={<Hammer className="size-5" />}
            step="02"
            title={t("automated.step2Title")}
            body={t("automated.step2Body")}
          />
          <Step
            icon={<Globe className="size-5" />}
            step="03"
            title={t("automated.step3Title")}
            body={t("automated.step3Body")}
          />
        </div>
      </section>

      {/* Operate — dashboard metrics */}
      <section className="border-t border-border py-20">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">
              {t("operate.title")}
            </h2>
            <p className="mt-3 text-muted-foreground">{t("operate.subtitle")}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Metric label={t("operate.metricUsers")} value="1,284" />
            <Metric label={t("operate.metricRetain")} value="42%" />
            <Metric label={t("operate.metricCost")} value="$3.10" />
            <Metric
              label={t("operate.metricStatus")}
              value={t("operate.statusOnline")}
              accent
            />
          </div>
        </div>
      </section>

      {/* Discover */}
      <section className="border-t border-border py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight">
          {t("discover.title")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          {t("discover.subtitle")}
        </p>
        <Link href="/discover" className="mt-8 inline-block">
          <Button variant="outline" size="lg" className="gap-2">
            {t("discover.cta")}
            <ArrowRight className="size-4" />
          </Button>
        </Link>
      </section>

      {/* CTA */}
      <section className="my-24 rounded-2xl border border-border bg-secondary/30 p-12 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">
          {t("cta.title")}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          {t("cta.subtitle")}
        </p>
        <Link href="/deploy" className="mt-8 inline-block">
          <Button size="lg" className="gap-2">
            <Rocket className="size-4" />
            {t("cta.button")}
          </Button>
        </Link>
      </section>
    </main>
  );
}

function Step({
  icon,
  step,
  title,
  body,
}: {
  icon: React.ReactNode;
  step: string;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-border p-6">
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-md bg-secondary p-2">{icon}</div>
        <span className="font-mono text-sm text-muted-foreground">{step}</span>
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold ${
          accent ? "text-emerald-400" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}
