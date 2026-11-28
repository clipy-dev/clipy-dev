import Link from "next/link";
import { Rocket } from "lucide-react";
import { getTranslations } from "next-intl/server";

/** Shared marketing-site footer. */
export async function Footer() {
  const t = await getTranslations("footer");

  const columns = [
    {
      heading: t("product"),
      links: [
        { href: "/deploy", label: t("deploy") },
        { href: "/discover", label: t("discover") },
        { href: "/pricing", label: t("pricing") },
        { href: "/docs", label: t("docs") },
      ],
    },
    {
      heading: t("company"),
      links: [
        { href: "/about", label: t("about") },
        { href: "/changelog", label: t("changelog") },
      ],
    },
    {
      heading: t("legal"),
      links: [
        { href: "/legal/privacy", label: t("privacy") },
        { href: "/legal/terms", label: t("terms") },
      ],
    },
  ];

  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 py-12 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Rocket className="size-5" />
            Clipy.dev
          </Link>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            {t("tagline")}
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.heading} className="flex flex-col gap-2 text-sm">
            <span className="font-medium text-foreground">{col.heading}</span>
            {col.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-muted-foreground hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-6xl px-6 pb-8 text-xs text-muted-foreground">
        © {new Date().getFullYear()} Clipy.dev — {t("rights")}
      </div>
    </footer>
  );
}
