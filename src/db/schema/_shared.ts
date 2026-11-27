import { randomUUID, randomBytes } from "node:crypto";

/**
 * Generate a prefixed, URL-safe, collision-resistant ID.
 *
 * e.g. prefixedId("prj") -> "prj_8f3a1c9e2b7d4f6a"
 *
 * We use 16 random bytes (128 bits) base36-encoded for compactness. This is
 * used for application-level entities (projects, deployments, env vars) so that
 * IDs are self-describing in logs, URLs and storage paths.
 */
export function prefixedId(prefix: string): string {
  // 16 bytes -> base36 gives ~24 chars of entropy; slice for a stable length.
  const raw = BigInt("0x" + randomBytes(16).toString("hex"))
    .toString(36)
    .padStart(20, "0");
  return `${prefix}_${raw}`;
}

/** Plain UUID v4 (used for Auth.js `users.id` to stay adapter-compatible). */
export function uuid(): string {
  return randomUUID();
}
