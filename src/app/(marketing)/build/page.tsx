import { getTranslations } from "next-intl/server";

import { BuildChat } from "@/components/build/build-chat";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("build") };
}

export default async function BuildPage({
  searchParams,
}: {
  searchParams: Promise<{ idea?: string }>;
}) {
  const t = await getTranslations("build");
  const { idea } = await searchParams;

  return (
    <main className="relative mx-auto max-w-5xl px-6 py-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] hero-glow" />

      <section className="mb-10 text-center animate-fade-up">
        <span className="inline-flex rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          {t("badge")}
        </span>
        <h1 className="mt-5 text-balance text-5xl font-semibold tracking-tight sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          {t("subtitle")}
        </p>
      </section>

      <div className="animate-fade-up-slow">
        <BuildChat initialIdea={idea ?? ""} />
      </div>
    </main>
  );
}
