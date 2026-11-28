import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("changelog");
  return { title: t("title") };
}

export default async function ChangelogPage() {
  const t = await getTranslations("changelog");
  const entries = t("entries").split("|");

  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
      <ul className="mt-10 space-y-4">
        {entries.map((entry, i) => (
          <li
            key={i}
            className="flex gap-4 rounded-xl border border-border p-5"
          >
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-400" />
            <p className="text-muted-foreground">{entry}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
