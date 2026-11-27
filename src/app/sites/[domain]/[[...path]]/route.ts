import { type NextRequest } from "next/server";
import { eq, or } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { getFile, contentTypeFor } from "@/lib/storage";

export const runtime = "nodejs";
// Served content is cached at the CDN/edge via Cache-Control headers below.
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ domain: string; path?: string[] }>;
};

/**
 * GET /[domain]/[...path]
 *
 * Internal route reached only via middleware rewrite from a tenant host. It
 * resolves the host -> project -> current deployment, then streams the matching
 * object out of storage with the correct Content-Type and cache headers.
 */
export async function GET(_req: NextRequest, ctx: RouteContext) {
  try {
    const { domain, path } = await ctx.params;
    const host = decodeURIComponent(domain).toLowerCase();

    // 1. Resolve host -> project (match subdomain OR custom domain).
    const rootSuffix = `.${env.NEXT_PUBLIC_ROOT_DOMAIN}`;
    const subdomain = host.endsWith(rootSuffix)
      ? host.slice(0, -rootSuffix.length)
      : null;

    const project = await db.query.projects.findFirst({
      where: subdomain
        ? or(
            eq(projects.subdomain, subdomain),
            eq(projects.custom_domain, host),
          )
        : eq(projects.custom_domain, host),
    });

    if (!project) {
      return notFound(`No site is configured for ${host}.`);
    }
    if (!project.current_deployment_path) {
      return notFound(
        `${project.name} has no production deployment yet.`,
        503,
      );
    }

    const base = project.current_deployment_path.replace(/\/+$/, "");
    const requestPath = (path ?? []).join("/");

    // 2. Resolve the object key, with sensible index/clean-URL fallbacks.
    const candidates = buildCandidates(base, requestPath);

    for (const key of candidates) {
      const object = await getFile(key);
      if (object) {
        return new Response(bufferToArrayBuffer(object.body), {
          status: 200,
          headers: {
            "Content-Type": object.contentType || contentTypeFor(key),
            "Content-Length": String(object.contentLength),
            "Cache-Control": cacheControlFor(key),
            ...(object.etag ? { ETag: object.etag } : {}),
            "X-Clipy-Project": project.id,
          },
        });
      }
    }

    // 3. SPA fallback: serve the deployment's root index.html so client-side
    //    routers can handle unknown paths.
    const spaFallback = await getFile(`${base}/index.html`);
    if (spaFallback) {
      return new Response(bufferToArrayBuffer(spaFallback.body), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=0, must-revalidate",
          "X-Clipy-Project": project.id,
          "X-Clipy-Fallback": "spa",
        },
      });
    }

    return notFound("The requested page could not be found.");
  } catch (error) {
    console.error("[domain route] failed:", (error as Error).message);
    return new Response("Internal Server Error", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

/**
 * Candidate object keys to try, in priority order, for a given request path.
 *  - ""          -> index.html
 *  - "about"     -> about, about.html, about/index.html
 *  - "about/"    -> about/index.html
 *  - "assets/x"  -> assets/x (exact)
 */
function buildCandidates(base: string, requestPath: string): string[] {
  const clean = requestPath.replace(/^\/+|\/+$/g, "");

  if (clean === "") {
    return [`${base}/index.html`];
  }

  const list = [`${base}/${clean}`];
  if (!/\.[a-z0-9]+$/i.test(clean)) {
    // Extensionless -> try pretty-URL variants.
    list.push(`${base}/${clean}.html`, `${base}/${clean}/index.html`);
  }
  return list;
}

/** HTML is revalidated on every request; hashed assets are cached hard. */
function cacheControlFor(key: string): string {
  if (/\.html?$/i.test(key)) {
    return "public, max-age=0, must-revalidate";
  }
  return "public, max-age=31536000, immutable";
}

function notFound(message: string, status = 404): Response {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${status} · Clipy.dev</title>
    <style>
      body{font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;background:#0a0a0a;color:#ededed;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}
      main{text-align:center;padding:2rem}
      h1{font-size:3rem;margin:0 0 .5rem}
      p{color:#a1a1a1}
      a{color:#3b82f6;text-decoration:none}
    </style>
  </head>
  <body>
    <main>
      <h1>${status}</h1>
      <p>${escapeHtml(message)}</p>
      <p><a href="https://${env.NEXT_PUBLIC_ROOT_DOMAIN}">Powered by Clipy.dev</a></p>
    </main>
  </body>
</html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Convert a Node Buffer to a tightly-sized ArrayBuffer for the Response body. */
function bufferToArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(
    buf.byteOffset,
    buf.byteOffset + buf.byteLength,
  ) as ArrayBuffer;
}
