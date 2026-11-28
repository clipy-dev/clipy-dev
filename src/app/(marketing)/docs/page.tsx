import Link from "next/link";
import { UploadCloud, Github, Globe, Terminal } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("docs") };
}

export default async function DocsPage() {
  const t = await getTranslations("docs");

  const sections = [
    { icon: <UploadCloud className="size-5" />, title: t("s1Title"), body: t("s1Body") },
    { icon: <Github className="size-5" />, title: t("s2Title"), body: t("s2Body") },
    { icon: <Globe className="size-5" />, title: t("s3Title"), body: t("s3Body") },
    { icon: <Terminal className="size-5" />, title: t("s4Title"), body: t("s4Body") },
  ];

  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>

      <div className="mt-12 space-y-10">
        {sections.map((s, i) => (
          <section key={i}>
            <h2 className="flex items-center gap-3 text-xl font-semibold">
              <span className="inline-flex rounded-lg bg-secondary p-2">
                {s.icon}
              </span>
              {s.title}
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {s.body}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-2xl border border-border p-6">
        <p className="text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-foreground underline">
            {t("cta")}
          </Link>
        </p>
      </div>
    </main>
  );
}
