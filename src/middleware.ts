import { NextResponse, type NextRequest } from "next/server";

/**
 * Clipy.dev routing middleware — the "magic" that maps hostnames to deployments.
 *
 * - Requests to the root domain (clipy.dev / www.clipy.dev / localhost) are
 *   served normally (marketing site, dashboard, auth, API).
 * - Requests to `<subdomain>.clipy.dev` or a custom domain are rewritten to the
 *   internal `/[domain]/[...path]` route, which streams the deployed static
 *   assets from object storage.
 *
 * This runs on the edge for every request (minus static assets, see `matcher`).
 */

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "clipy.dev";

export function middleware(req: NextRequest) {
  const url = req.nextUrl;

  // Derive a clean, lowercase hostname without a port.
  const rawHost = (req.headers.get("host") ?? "").toLowerCase();
  const hostname = rawHost.split(":")[0] ?? "";

  // Local dev convenience: treat localhost / 127.0.0.1 as the root domain.
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost");

  // The platform's own Vercel host (e.g. clipy-dev.vercel.app or a preview
  // deployment URL) serves the app itself — marketing/dashboard/auth — NOT a
  // tenant site. Treat it as the root domain so it isn't rewritten to the
  // tenant file server. Real tenant routing happens once a wildcard custom
  // domain (e.g. *.clipy.dev) is attached to the project.
  const isPlatformVercelHost = hostname.endsWith(".vercel.app");

  const isRootDomain =
    isLocal ||
    isPlatformVercelHost ||
    hostname === ROOT_DOMAIN ||
    hostname === `www.${ROOT_DOMAIN}`;

  // Root domain -> serve the app as-is (marketing, dashboard, auth, api).
  if (isRootDomain) {
    return NextResponse.next();
  }

  // Otherwise this is a tenant host: a Clipy subdomain or a custom domain.
  // Rewrite to the internal /sites/[domain] file server, passing the full host
  // as the [domain] segment. Using a dedicated /sites prefix means unknown
  // paths on the platform host itself fall through to a normal Next.js 404
  // instead of being hijacked by the tenant catch-all.
  const pathWithQuery = `${url.pathname}${url.search}`;
  const rewriteUrl = new URL(
    `/sites/${encodeURIComponent(hostname)}${pathWithQuery}`,
    req.url,
  );

  return NextResponse.rewrite(rewriteUrl);
}

export const config = {
  /**
   * Run on everything EXCEPT Next.js internals and the platform API:
   *  - /api        (platform API lives on the root domain)
   *  - /_next      (Next.js internals & build assets)
   *  - /_static, /_vercel
   *  - /favicon.ico
   *
   * We deliberately DO match requests with file extensions (e.g. `/style.css`,
   * `/assets/app.js`) because tenant hosts need those rewritten to object
   * storage. Root-domain requests for the same shapes simply pass through via
   * `NextResponse.next()` — hostname discrimination happens in the middleware.
   */
  matcher: [
    "/((?!api/|_next/|_static/|_vercel/|favicon\\.ico).*)",
  ],
};
