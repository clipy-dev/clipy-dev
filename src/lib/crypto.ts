import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

import { env } from "@/env.mjs";

/**
 * AES-256-GCM encryption helpers for secrets at rest.
 *
 * Used to encrypt sensitive values (env_variables.value, users.github_token)
 * BEFORE they are written to Turso, and to decrypt them only transiently in
 * memory when needed by the deployment pipeline.
 *
 * Wire format (all concatenated, then base64-encoded):
 *   [ 12-byte IV ][ 16-byte auth tag ][ ciphertext ]
 *
 * NOTE: GCM must never reuse an (key, IV) pair, so a fresh random 12-byte IV is
 * generated per encryption.
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits — recommended for GCM
const AUTH_TAG_LENGTH = 16;

/** Decode the 64-char hex ENCRYPTION_KEY into a 32-byte buffer (cached). */
let cachedKey: Buffer | null = null;
function getKey(): Buffer {
  if (cachedKey) return cachedKey;
  const key = Buffer.from(env.ENCRYPTION_KEY, "hex");
  if (key.length !== 32) {
    throw new Error(
      "ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex chars).",
    );
  }
  cachedKey = key;
  return key;
}

/**
 * Encrypt a UTF-8 plaintext string. Returns a base64 string safe to store in a
 * text column. Throws if encryption fails.
 */
export function encrypt(plaintext: string): string {
  try {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, getKey(), iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, authTag, encrypted]).toString("base64");
  } catch (error) {
    // Never leak plaintext into logs.
    console.error("[crypto] encryption failed:", (error as Error).message);
    throw new Error("Failed to encrypt value.");
  }
}

/**
 * Decrypt a base64 payload produced by `encrypt`. Throws if the payload is
 * malformed or the auth tag does not verify (tamper detection).
 */
export function decrypt(payload: string): string {
  try {
    const data = Buffer.from(payload, "base64");
    if (data.length < IV_LENGTH + AUTH_TAG_LENGTH) {
      throw new Error("Ciphertext too short.");
    }
    const iv = data.subarray(0, IV_LENGTH);
    const authTag = data.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const ciphertext = data.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const decipher = createDecipheriv(ALGORITHM, getKey(), iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch (error) {
    console.error("[crypto] decryption failed:", (error as Error).message);
    throw new Error("Failed to decrypt value.");
  }
}

/**
 * Constant-time comparison of two strings (e.g. HMAC signatures) to avoid
 * timing side-channels.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
