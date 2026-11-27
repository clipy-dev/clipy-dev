import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep, posix } from "node:path";

import { env } from "@/env.mjs";

/**
 * Storage utility — a provider-agnostic wrapper over Supabase Storage's
 * S3-style object API (reached here via its REST endpoint using the project's
 * service_role key, server-side only). Everything deployment-related funnels
 * through here, so the backing store can be swapped by changing this file +
 * the storage env vars alone.
 *
 * Auth: SUPABASE_SERVICE_ROLE_KEY (bypasses RLS — never expose to the client).
 */

// A minimal content-type table (avoids a runtime `mime` dependency).
const MIME_TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  map: "application/json; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  eot: "application/vnd.ms-fontobject",
  pdf: "application/pdf",
  wasm: "application/wasm",
  webmanifest: "application/manifest+json",
};

export function contentTypeFor(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

const BUCKET = env.STORAGE_BUCKET;
const API_BASE = `${env.SUPABASE_URL.replace(/\/+$/, "")}/storage/v1`;

function authHeaders(extra: Record<string, string> = {}): HeadersInit {
  return {
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra,
  };
}

/** Strip leading slashes, normalise separators, and URL-encode each segment. */
function normalizeKey(key: string): string {
  return key.replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/^\/+/, "");
}
function encodeKey(key: string): string {
  return normalizeKey(key).split("/").map(encodeURIComponent).join("/");
}

function objectUrl(key: string): string {
  return `${API_BASE}/object/${encodeURIComponent(BUCKET)}/${encodeKey(key)}`;
}

export interface UploadResult {
  key: string;
  size: number;
  contentType: string;
}

/**
 * Upload a single object (upsert). `body` may be a Buffer, Uint8Array or string.
 * Content type is inferred from the key unless overridden.
 */
export async function uploadFile(
  key: string,
  body: Buffer | Uint8Array | string,
  options: { contentType?: string; cacheControl?: string } = {},
): Promise<UploadResult> {
  const normalizedKey = normalizeKey(key);
  const contentType = options.contentType ?? contentTypeFor(normalizedKey);
  const payload = typeof body === "string" ? Buffer.from(body, "utf8") : body;
  const size = payload.byteLength;

  try {
    const res = await fetch(objectUrl(normalizedKey), {
      method: "POST",
      headers: authHeaders({
        "Content-Type": contentType,
        // Overwrite if the object already exists (re-deploys reuse paths).
        "x-upsert": "true",
        "cache-control": options.cacheControl ?? defaultCacheControl(normalizedKey),
      }),
      body: payload as BodyInit,
    });
    if (!res.ok) {
      throw new Error(`${res.status} ${await safeText(res)}`);
    }
    return { key: normalizedKey, size, contentType };
  } catch (error) {
    console.error(
      `[storage] uploadFile failed for key="${normalizedKey}":`,
      (error as Error).message,
    );
    throw new Error(`Failed to upload file: ${normalizedKey}`);
  }
}

/**
 * Recursively upload every file under `localDir` to `keyPrefix/<relative path>`
 * with bounded concurrency. Returns the uploaded objects + total bytes.
 */
export async function uploadDirectory(
  localDir: string,
  keyPrefix: string,
  options: { concurrency?: number } = {},
): Promise<{ uploaded: UploadResult[]; totalBytes: number }> {
  const concurrency = options.concurrency ?? 12;
  const files = await walkDirectory(localDir);

  const results: UploadResult[] = [];
  let totalBytes = 0;

  let cursor = 0;
  async function worker() {
    while (cursor < files.length) {
      const index = cursor++;
      const absolutePath = files[index]!;
      const rel = relative(localDir, absolutePath).split(sep).join(posix.sep);
      const key = normalizeKey(`${keyPrefix}/${rel}`);
      const buf = await readFile(absolutePath);
      const result = await uploadFile(key, buf);
      results.push(result);
      totalBytes += result.size;
    }
  }

  try {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, files.length || 1) }, worker),
    );
  } catch (error) {
    console.error(
      `[storage] uploadDirectory failed for prefix="${keyPrefix}":`,
      (error as Error).message,
    );
    throw new Error(`Failed to upload directory to ${keyPrefix}`);
  }

  return { uploaded: results, totalBytes };
}

export interface FetchedObject {
  body: Buffer;
  contentType: string;
  contentLength: number;
  etag?: string;
  lastModified?: Date;
}

/**
 * Fetch a single object fully into memory. Returns null when the key is absent
 * (404 / 400 "not found"), throws on any other error.
 */
export async function getFile(key: string): Promise<FetchedObject | null> {
  const normalizedKey = normalizeKey(key);
  try {
    const res = await fetch(objectUrl(normalizedKey), {
      method: "GET",
      headers: authHeaders(),
    });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) {
      throw new Error(`${res.status} ${await safeText(res)}`);
    }
    const body = Buffer.from(await res.arrayBuffer());
    const lastModifiedHeader = res.headers.get("last-modified");
    return {
      body,
      contentType: res.headers.get("content-type") ?? contentTypeFor(normalizedKey),
      contentLength: body.byteLength,
      etag: res.headers.get("etag") ?? undefined,
      lastModified: lastModifiedHeader ? new Date(lastModifiedHeader) : undefined,
    };
  } catch (error) {
    console.error(
      `[storage] getFile failed for key="${normalizedKey}":`,
      (error as Error).message,
    );
    throw new Error(`Failed to read file: ${normalizedKey}`);
  }
}

/** Return true if an object exists (uses the metadata endpoint, no body). */
export async function fileExists(key: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${API_BASE}/object/info/${encodeURIComponent(BUCKET)}/${encodeKey(key)}`,
      { method: "GET", headers: authHeaders() },
    );
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Delete every object under a prefix (e.g. when removing an old deployment).
 * Lists recursively, then bulk-deletes.
 */
export async function deletePrefix(prefix: string): Promise<number> {
  const normalizedPrefix = normalizeKey(prefix);
  try {
    const keys = await listAll(normalizedPrefix);
    if (keys.length === 0) return 0;

    const res = await fetch(`${API_BASE}/object/${encodeURIComponent(BUCKET)}`, {
      method: "DELETE",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ prefixes: keys }),
    });
    if (!res.ok) throw new Error(`${res.status} ${await safeText(res)}`);
    return keys.length;
  } catch (error) {
    console.error(
      `[storage] deletePrefix failed for prefix="${normalizedPrefix}":`,
      (error as Error).message,
    );
    throw new Error(`Failed to delete prefix: ${normalizedPrefix}`);
  }
}

// ----------------------------------------------------------------------------
// Internal helpers
// ----------------------------------------------------------------------------

/** Long-cache immutable hashed assets, short-cache HTML (changes per deploy). */
function defaultCacheControl(key: string): string {
  if (/\.html?$/i.test(key)) return "max-age=0";
  return "max-age=31536000, immutable";
}

/** Recursively collect absolute file paths under `dir`. */
async function walkDirectory(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkDirectory(full)));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Recursively list every object key under a prefix via the storage list API. */
async function listAll(prefix: string): Promise<string[]> {
  const found: string[] = [];

  async function listFolder(folder: string): Promise<void> {
    let offset = 0;
    const limit = 100;
    // Paginate this folder level.
    for (;;) {
      const res = await fetch(`${API_BASE}/object/list/${encodeURIComponent(BUCKET)}`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prefix: folder ? `${folder}/` : "", limit, offset }),
      });
      if (!res.ok) throw new Error(`${res.status} ${await safeText(res)}`);
      const items = (await res.json()) as Array<{
        name: string;
        id: string | null;
      }>;
      for (const item of items) {
        const full = folder ? `${folder}/${item.name}` : item.name;
        // A null id denotes a "folder" (prefix); recurse into it.
        if (item.id === null) await listFolder(full);
        else found.push(full);
      }
      if (items.length < limit) break;
      offset += limit;
    }
  }

  await listFolder(prefix.replace(/\/+$/, ""));
  return found;
}

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 200);
  } catch {
    return "";
  }
}
