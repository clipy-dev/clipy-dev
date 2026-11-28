"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";

const LOCALE_COOKIE = "clipy-locale";

/** Locale options shown in the toggle, matching PocketBay's EN / 中文 switch. */
const OPTIONS = [
  { value: "en", label: "EN" },
  { value: "zh", label: "中文" },
] as const;

/**
 * Header language switch. Writes the chosen locale to a cookie (one year) and
 * refreshes server components so all `next-intl` copy re-renders — no URL
 * prefix, so the tenant subdomain routing in middleware is untouched.
 */
export function LanguageToggle() {
  const active = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function select(next: string) {
    if (next === active) return;
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div
      className="flex items-center rounded-full border border-border/70 p-0.5 text-xs"
      role="group"
      aria-label="Language"
    >
      <Languages className="ml-1.5 mr-0.5 size-3.5 text-muted-foreground" aria-hidden />
      {OPTIONS.map((opt) => {
        const selected = opt.value === active;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => select(opt.value)}
            disabled={isPending}
            aria-pressed={selected}
            className={`rounded-full px-2 py-0.5 transition-colors ${
              selected
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            } ${isPending ? "opacity-60" : ""}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
