import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

// 直接用 process.env 避免 env.ts 驗證在缺少變數時爆炸

/**
 * 應用層加密工具（AES-256-GCM）。
 *
 * 用途：GitHub Access Token 與專案環境變數的值，在寫入 Turso 之前
 * 一律先在這裡加密。資料庫只看得到密文，因此 DB 快照、備份或唯讀
 * replica 外流時，機密仍然無法被使用。
 *
 * 儲存格式（單行字串，便於放進 text 欄位）：
 *
 *   v1.<iv_base64url>.<authTag_base64url>.<ciphertext_base64url>
 *
 * 版本前綴讓未來輪替金鑰或換演算法時可以平滑遷移：舊資料仍能以
 * v1 分支解開，新資料寫成 v2。
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // GCM 建議的 96-bit nonce
const AUTH_TAG_LENGTH = 16;
const CURRENT_VERSION = 'v1';

/** 加密失敗／驗證失敗時拋出的具名錯誤，便於上層分流處理。 */
export class CryptoError extends Error {
  override readonly name = 'CryptoError';

  constructor(
    message: string,
    readonly code: 'INVALID_KEY' | 'MALFORMED_PAYLOAD' | 'DECRYPT_FAILED',
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

let cachedKey: Buffer | null = null;

/** 把 hex 字串形式的主金鑰轉為 32-byte Buffer，並快取結果。 */
function getKey(): Buffer {
  if (cachedKey) return cachedKey;

  const hexKey = process.env.ENCRYPTION_KEY;
  if (!hexKey) {
    throw new CryptoError(
      'ENCRYPTION_KEY 未設定，加解密功能無法使用。',
      'INVALID_KEY',
    );
  }
  const key = Buffer.from(hexKey, 'hex');
  if (key.length !== 32) {
    throw new CryptoError(
      'ENCRYPTION_KEY 必須是 32 bytes（64 個 hex 字元），請用 `openssl rand -hex 32` 重新產生。',
      'INVALID_KEY',
    );
  }
  cachedKey = key;
  return key;
}

function toB64Url(buffer: Buffer): string {
  return buffer.toString('base64url');
}

function fromB64Url(value: string): Buffer {
  return Buffer.from(value, 'base64url');
}

/**
 * 加密明文機密。
 *
 * @param plaintext 要保護的明文（Token、環境變數值等）
 * @param aad 選填的 Additional Authenticated Data。建議傳入與該筆資料
 *            綁定的識別字串（例如 `${projectId}:${key}`），這樣密文被
 *            複製到別筆紀錄時會驗證失敗，可防止跨專案的密文搬移攻擊。
 */
export function encryptSecret(plaintext: string, aad?: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv, { authTagLength: AUTH_TAG_LENGTH });

  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'));

  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [CURRENT_VERSION, toB64Url(iv), toB64Url(authTag), toB64Url(ciphertext)].join('.');
}

/**
 * 解密由 `encryptSecret` 產生的字串。
 *
 * AAD 必須與加密時一致，否則 GCM 驗證會失敗並拋出 `CryptoError`。
 */
export function decryptSecret(payload: string, aad?: string): string {
  const parts = payload.split('.');
  if (parts.length !== 4) {
    throw new CryptoError('密文格式不正確，應為 v1.<iv>.<tag>.<ciphertext>', 'MALFORMED_PAYLOAD');
  }

  const [version, ivPart, tagPart, dataPart] = parts as [string, string, string, string];
  if (version !== CURRENT_VERSION) {
    throw new CryptoError(`不支援的密文版本：${version}`, 'MALFORMED_PAYLOAD');
  }

  try {
    const decipher = createDecipheriv(ALGORITHM, getKey(), fromB64Url(ivPart), {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(fromB64Url(tagPart));
    if (aad) decipher.setAAD(Buffer.from(aad, 'utf8'));

    return Buffer.concat([decipher.update(fromB64Url(dataPart)), decipher.final()]).toString('utf8');
  } catch (error) {
    // 不要把底層錯誤訊息直接外洩給呼叫端，避免成為 oracle。
    console.error('[crypto] 解密失敗', { version, error });
    throw new CryptoError('解密失敗：金鑰不符、資料毀損或 AAD 不一致。', 'DECRYPT_FAILED', { cause: error });
  }
}

/** 判斷欄位值是否已經是本模組產生的密文（用於資料遷移時的 idempotent 處理）。 */
export function isEncrypted(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/.test(value);
}

/**
 * 遮罩機密，用於控制台列表與日誌。
 * 永遠回傳固定長度，避免從遮罩長度推測原值長度。
 */
export function maskSecret(_value: string): string {
  return '••••••••••••';
}

/** 定時安全的字串比較，用於比對 webhook 簽章等場景。 */
export function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

/** AAD 慣例：環境變數綁定專案與 key，防止密文被搬到其他紀錄。 */
export const envVariableAad = (projectId: string, key: string, environment: string) =>
  `env:${projectId}:${environment}:${key}`;

/** AAD 慣例：GitHub Token 綁定使用者。 */
export const githubTokenAad = (userId: string) => `github_token:${userId}`;
