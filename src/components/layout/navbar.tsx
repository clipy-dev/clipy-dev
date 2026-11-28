import Link from "next/link";
import { Rocket, Github } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { auth } from "@/lib/auth";

const REPO_URL = "https://github.com/clipy-dev/clipy-dev";

/** Shared marketing-site top navigation. */
export async function Navbar() {
  const session = await auth();
  const t = await getTranslations("nav");

  const links = [
    { href: "/discover", label: t("discover") },
    { href: "/deploy", label: t("deploy") },
    { href: "/pricing", label: t("pricing") },
    { href: "/docs", label: t("docs") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Rocket className="size-5" />
          Clipy.dev
        </Link>
        <nav className="flex items-center gap-1">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hidden sm:block">
              <Button variant="ghost" size="sm">
                {link.label}
              </Button>
            </Link>
          ))}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("github")}
            className="hidden sm:block"
          >
            <Button variant="ghost" size="icon">
              <Github className="size-4" />
            </Button>
          </a>
          <div className="mx-1">
            <LanguageToggle />
          </div>
          {session?.user ? (
            <Link href="/dashboard">
              <Button size="sm">{t("dashboard")}</Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="sm">{t("signIn")}</Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
