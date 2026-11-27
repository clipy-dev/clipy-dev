import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/**
 * 全站環境變數的單一事實來源。
 *
 * 任何地方都不要直接讀 `process.env`：改用 `import { env } from '@/env'`，
 * 這樣型別與執行期驗證才會一致。缺漏或格式錯誤的變數會在 `next build`
 * 階段直接讓建置失敗，而不是等到線上才爆掉。
 */
export const env = createEnv({
  /** 僅在伺服器端可讀取的機密。 */
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    // ---------- Turso (libSQL) ----------
    TURSO_DATABASE_URL: z
      .string()
      .min(1)
      .refine(
        (value) => value.startsWith('libsql://') || value.startsWith('http://') || value.startsWith('file:'),
        '必須是 libsql:// (Turso 雲端)、http:// (本地 sqld) 或 file: (本地檔案) 開頭',
      ),
    TURSO_AUTH_TOKEN: z.string().min(1).optional(),

    // ---------- Auth.js ----------
    // openssl rand -base64 32
    AUTH_SECRET: z.string().min(32, 'AUTH_SECRET 至少需要 32 字元，請用 `openssl rand -base64 32` 產生').optional(),
    AUTH_URL: z.string().url().optional(),
    AUTH_TRUST_HOST: z
      .string()
      .optional()
      .transform((value) => value === 'true'),

    // ---------- GitHub OAuth / App ----------
    GITHUB_ID: z.string().min(1).optional(),
    GITHUB_SECRET: z.string().min(1).optional(),
    /** GitHub Webhook 的 HMAC 共享密鑰，用於驗證 X-Hub-Signature-256。 */
    GITHUB_WEBHOOK_SECRET: z.string().min(1).optional(),

    // ---------- Email (Magic Link) ----------
    EMAIL_SERVER_HOST: z.string().min(1).optional(),
    EMAIL_SERVER_PORT: z.coerce.number().int().positive().default(587),
    EMAIL_SERVER_USER: z.string().min(1).optional(),
    EMAIL_SERVER_PASSWORD: z.string().min(1).optional(),
    EMAIL_FROM: z.string().email().optional(),

    // ---------- 應用層加密 ----------
    /**
     * AES-256-GCM 主金鑰，必須是 64 個十六進位字元（= 32 bytes）。
     * 產生方式：`openssl rand -hex 32`
     */
    ENCRYPTION_KEY: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY 必須是 64 個十六進位字元，請用 `openssl rand -hex 32` 產生')
      .optional(),

    // ---------- 物件儲存 (S3 相容) — 全部 optional，尚未設定時改用 GitHub repo 儲存 ----------
    STORAGE_ENDPOINT: z.string().url().optional(),
    STORAGE_REGION: z.string().min(1).default('auto'),
    STORAGE_BUCKET: z.string().min(1).optional(),
    STORAGE_ACCESS_KEY_ID: z.string().min(1).optional(),
    STORAGE_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    /** 若 bucket 有綁公開 CDN 網域，填入後靜態資源可直接導向該網域。 */
    STORAGE_PUBLIC_BASE_URL: z.string().url().optional(),
  },

  /** 會被內嵌進瀏覽器 bundle 的公開變數，不可放任何機密。 */
  client: {
    /** 平台的根網域，子網域路由與網址組裝都以此為基準。 */
    NEXT_PUBLIC_ROOT_DOMAIN: z.string().min(1).default('clipy.dev'),
    NEXT_PUBLIC_APP_URL: z.string().url().default('https://clipy.dev'),
  },

  /**
   * Next.js 的 edge/client runtime 無法列舉 `process.env`，
   * 因此需要手動把用到的變數列出來。
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_URL: process.env.AUTH_URL,
    AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
    GITHUB_ID: process.env.GITHUB_ID,
    GITHUB_SECRET: process.env.GITHUB_SECRET,
    GITHUB_WEBHOOK_SECRET: process.env.GITHUB_WEBHOOK_SECRET,
    EMAIL_SERVER_HOST: process.env.EMAIL_SERVER_HOST,
    EMAIL_SERVER_PORT: process.env.EMAIL_SERVER_PORT,
    EMAIL_SERVER_USER: process.env.EMAIL_SERVER_USER,
    EMAIL_SERVER_PASSWORD: process.env.EMAIL_SERVER_PASSWORD,
    EMAIL_FROM: process.env.EMAIL_FROM,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT,
    STORAGE_REGION: process.env.STORAGE_REGION,
    STORAGE_BUCKET: process.env.STORAGE_BUCKET,
    STORAGE_ACCESS_KEY_ID: process.env.STORAGE_ACCESS_KEY_ID,
    STORAGE_SECRET_ACCESS_KEY: process.env.STORAGE_SECRET_ACCESS_KEY,
    STORAGE_PUBLIC_BASE_URL: process.env.STORAGE_PUBLIC_BASE_URL,
    NEXT_PUBLIC_ROOT_DOMAIN: process.env.NEXT_PUBLIC_ROOT_DOMAIN,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },

  /** CI 或 Docker build 階段可設 SKIP_ENV_VALIDATION=1 跳過驗證。 */
  skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
  emptyStringAsUndefined: true,
});
