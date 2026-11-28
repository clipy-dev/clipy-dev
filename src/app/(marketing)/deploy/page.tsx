import Link from "next/link";
import { Rocket } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("deploy") };
}

export default async function DeployPage() {
  const t = await getTranslations("deploy");
  const sources = t("sources").split(",");
  const types = t("types").split(",");
  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];

  return (
    <main className="mx-auto max-w-4xl px-6 py-20">
      <section className="text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
          {t("subtitle")}
        </p>
        <Link href="/login" className="mt-8 inline-block">
          <Button size="lg" className="gap-2">
            <Rocket className="size-4" />
            {t("cta")}
          </Button>
        </Link>
      </section>

      <section className="mt-16 grid gap-8 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-6">
          <h2 className="font-semibold">{t("sourcesTitle")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {sources.map((s) => (
              <span
                key={s}
                className="rounded-full border border-border bg-secondary/40 px-3 py-1 text-sm"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border p-6">
          <h2 className="font-semibold">{t("typesTitle")}</h2>
          <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
            {types.map((ty) => (
              <li key={ty}>• {ty}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-semibold tracking-tight">
          {t("stepsTitle")}
        </h2>
        <ol className="mt-6 space-y-4">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border font-mono text-sm">
                {i + 1}
              </span>
              <p className="pt-1 text-muted-foreground">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
