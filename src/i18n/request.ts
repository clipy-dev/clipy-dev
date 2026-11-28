import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

/** Locales Clipy.dev ships UI copy for. `en` is the source/fallback. */
export const locales = ["en", "zh"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "clipy-locale";

function isLocale(value: string | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/**
 * Resolve the active locale WITHOUT a URL prefix (cookie-first, then the
 * browser's Accept-Language as an "Auto" default). URL-prefixed routing would
 * collide with the tenant subdomain rewrite in `src/middleware.ts`, so Clipy
 * keeps the locale entirely in a cookie — mirroring PocketBay's header toggle.
 */
export async function resolveLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;

  // "Auto": fall back to the first supported Accept-Language match.
  const accept = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  if (accept.includes("zh")) return "zh";
  return defaultLocale;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
