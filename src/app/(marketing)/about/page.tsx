import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("footer");
  return { title: t("about") };
}

export default async function AboutPage() {
  const t = await getTranslations("about");

  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
        {t("title")}
      </h1>
      <div className="mt-8 space-y-5 text-lg text-muted-foreground">
        <p>{t("body1")}</p>
        <p>{t("body2")}</p>
        <p>{t("body3")}</p>
      </div>
    </main>
  );
}
