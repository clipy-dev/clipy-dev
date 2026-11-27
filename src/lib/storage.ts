import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';

import { env } from '@/env';

/**
 * 通用物件儲存工具。
 *
 * 刻意只依賴 S3 API，因此同一份程式可直接對接 AWS S3、Cloudflare R2、
 * MinIO 或任何 S3 相容服務 —— 只要改環境變數即可，不必動程式碼。
 */

export class StorageError extends Error {
  override readonly name = 'StorageError';

  constructor(
    message: string,
    readonly code: 'NOT_FOUND' | 'UPLOAD_FAILED' | 'DOWNLOAD_FAILED' | 'DELETE_FAILED' | 'LIST_FAILED',
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

const globalForStorage = globalThis as unknown as { __clipyS3?: S3Client };

const IS_STORAGE_CONFIGURED = Boolean(env.STORAGE_ACCESS_KEY_ID && env.STORAGE_SECRET_ACCESS_KEY && env.STORAGE_BUCKET);

function createS3Client(): S3Client {
  if (!IS_STORAGE_CONFIGURED) {
    // 回傳一個 stub — 實際呼叫時會在各函式中拋錯
    return new S3Client({ region: 'auto' });
  }
  return new S3Client({
    region: env.STORAGE_REGION,
    ...(env.STORAGE_ENDPOINT ? { endpoint: env.STORAGE_ENDPOINT, forcePathStyle: true } : {}),
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY_ID!,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY!,
    },
    maxAttempts: 3,
  });
}

export const s3 = globalForStorage.__clipyS3 ?? createS3Client();
if (process.env.NODE_ENV !== 'production') globalForStorage.__clipyS3 = s3;

export const BUCKET = env.STORAGE_BUCKET ?? 'clipy-deployments';

export function ensureStorageConfigured(): void {
  if (!IS_STORAGE_CONFIGURED) {
    throw new StorageError('物件儲存未設定（需要 STORAGE_ACCESS_KEY_ID、STORAGE_SECRET_ACCESS_KEY、STORAGE_BUCKET）', 'UPLOAD_FAILED');
  }
}

// ---------------------------------------------------------------------------
// MIME 類型
// ---------------------------------------------------------------------------

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.webmanifest': 'application/manifest+json',
};

/** 依副檔名推斷 Content-Type，未知類型回退為 octet-stream。 */
export function contentTypeFor(filePath: string): string {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * 依副檔名決定 Cache-Control。
 *
 * HTML 必須隨時可被換掉（部署後立刻生效），因此不快取；
 * 帶 hash 的靜態資源（JS/CSS/字型/圖片）則可以長期 immutable 快取。
 */
export function cacheControlFor(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html' || ext === '.htm' || filePath.endsWith('.webmanifest')) {
    return 'public, max-age=0, must-revalidate';
  }
  if (ext === '.json' || ext === '.xml' || ext === '.txt') {
    return 'public, max-age=60, stale-while-revalidate=300';
  }
  return 'public, max-age=31536000, immutable';
}

// ---------------------------------------------------------------------------
// 基本操作
// ---------------------------------------------------------------------------

export interface UploadFileOptions {
  /** 物件 key，例如 `prj_x/dep_y/index.html`。 */
  key: string;
  body: Buffer | Uint8Array | string | Readable;
  contentType?: string;
  cacheControl?: string;
  contentLength?: number;
  metadata?: Record<string, string>;
}

export interface StoredObject {
  key: string;
  size: number;
  contentType: string;
}

/** 上傳單一物件。小檔走 PutObject，串流則交給 lib-storage 分段上傳。 */
export async function uploadFile(options: UploadFileOptions): Promise<StoredObject> {
  const { key, body, metadata } = options;
  const contentType = options.contentType ?? contentTypeFor(key);
  const cacheControl = options.cacheControl ?? cacheControlFor(key);

  try {
    if (body instanceof Readable) {
      const upload = new Upload({
        client: s3,
        params: {
          Bucket: BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: cacheControl,
          Metadata: metadata,
        },
        queueSize: 4,
        partSize: 8 * 1024 * 1024,
      });
      await upload.done();
      return { key, size: options.contentLength ?? 0, contentType };
    }

    const buffer = typeof body === 'string' ? Buffer.from(body, 'utf8') : Buffer.from(body);
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: cacheControl,
        ContentLength: buffer.byteLength,
        Metadata: metadata,
      }),
    );
    return { key, size: buffer.byteLength, contentType };
  } catch (error) {
    console.error('[storage] 上傳失敗', { key, error });
    throw new StorageError(`上傳物件失敗：${key}`, 'UPLOAD_FAILED', { cause: error });
  }
}

export interface UploadDirectoryResult {
  uploaded: StoredObject[];
  fileCount: number;
  totalBytes: number;
}

export interface UploadDirectoryOptions {
  /** 本機目錄（通常是解壓後的暫存資料夾）。 */
  sourceDir: string;
  /** 物件 key 前綴，例如 `prj_x/dep_y`。 */
  destPrefix: string;
  /** 同時上傳的檔案數，預設 8。 */
  concurrency?: number;
  /** 要略過的檔名／目錄名。 */
  ignore?: ReadonlySet<string>;
  /** 單檔大小上限，超過直接拒絕，預設 100MB。 */
  maxFileBytes?: number;
}

const DEFAULT_IGNORE = new Set(['.git', '.github', 'node_modules', '.DS_Store', '__MACOSX', '.env', '.env.local']);

/** 遞迴列出目錄下所有檔案的相對路徑（POSIX 風格）。 */
export async function listLocalFiles(
  rootDir: string,
  ignore: ReadonlySet<string> = DEFAULT_IGNORE,
): Promise<string[]> {
  const results: string[] = [];

  async function walk(currentDir: string): Promise<void> {
    const entries = await readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (ignore.has(entry.name)) continue;
      const absolute = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        await walk(absolute);
      } else if (entry.isFile()) {
        results.push(path.relative(rootDir, absolute).split(path.sep).join('/'));
      }
      // 符號連結一律忽略：壓縮檔內的 symlink 可能指向容器內的敏感路徑。
    }
  }

  await walk(rootDir);
  return results;
}

/**
 * 遞迴上傳整個目錄。
 *
 * 以固定併發度分批上傳，避免一次開太多連線把 serverless 的 socket
 * 配額吃光；任何一個檔案失敗就整批失敗，由呼叫端將部署標記為 error。
 */
export async function uploadDirectory(options: UploadDirectoryOptions): Promise<UploadDirectoryResult> {
  const {
    sourceDir,
    destPrefix,
    concurrency = 8,
    ignore = DEFAULT_IGNORE,
    maxFileBytes = 100 * 1024 * 1024,
  } = options;

  const relativePaths = await listLocalFiles(sourceDir, ignore);
  if (relativePaths.length === 0) {
    throw new StorageError('來源目錄沒有任何可上傳的檔案。', 'UPLOAD_FAILED');
  }

  const uploaded: StoredObject[] = [];
  let totalBytes = 0;
  const prefix = destPrefix.replace(/\/+$/, '');

  for (let offset = 0; offset < relativePaths.length; offset += concurrency) {
    const batch = relativePaths.slice(offset, offset + concurrency);

    const settled = await Promise.all(
      batch.map(async (relativePath) => {
        const absolute = path.join(sourceDir, relativePath);
        const info = await stat(absolute);

        if (info.size > maxFileBytes) {
          throw new StorageError(
            `檔案過大無法上傳：${relativePath}（${info.size} bytes，上限 ${maxFileBytes} bytes）`,
            'UPLOAD_FAILED',
          );
        }

        const key = `${prefix}/${relativePath}`;
        const result = await uploadFile({
          key,
          body: createReadStream(absolute),
          contentType: contentTypeFor(relativePath),
          cacheControl: cacheControlFor(relativePath),
          contentLength: info.size,
        });
        return { ...result, size: info.size };
      }),
    );

    for (const item of settled) {
      uploaded.push(item);
      totalBytes += item.size;
    }
  }

  return { uploaded, fileCount: uploaded.length, totalBytes };
}

export interface FetchedFile {
  body: Readable;
  contentType: string;
  contentLength: number | undefined;
  etag: string | undefined;
  lastModified: Date | undefined;
  cacheControl: string | undefined;
}

/**
 * 取得單一物件（串流），供子網域路由直接轉送給瀏覽器。
 * 物件不存在時回傳 `null`，讓呼叫端自行決定 404 行為。
 */
export async function getFile(key: string): Promise<FetchedFile | null> {
  try {
    const result = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
    if (!result.Body) return null;

    return {
      body: result.Body as Readable,
      contentType: result.ContentType ?? contentTypeFor(key),
      contentLength: result.ContentLength,
      etag: result.ETag,
      lastModified: result.LastModified,
      cacheControl: result.CacheControl,
    };
  } catch (error) {
    if (error instanceof NoSuchKey || error instanceof NotFound) return null;
    // 某些 S3 相容服務只回 HTTP 狀態碼而不帶具名錯誤類別。
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;

    console.error('[storage] 讀取物件失敗', { key, error });
    throw new StorageError(`讀取物件失敗：${key}`, 'DOWNLOAD_FAILED', { cause: error });
  }
}

/** 把物件完整讀進記憶體，僅用於小檔（例如建置日誌片段）。 */
export async function getFileAsBuffer(key: string): Promise<Buffer | null> {
  const file = await getFile(key);
  if (!file) return null;

  const chunks: Buffer[] = [];
  for await (const chunk of file.body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
  }
  return Buffer.concat(chunks);
}

/** 確認物件是否存在，不下載內容。 */
export async function fileExists(key: string): Promise<boolean> {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (error instanceof NotFound || status === 404) return false;
    console.error('[storage] HeadObject 失敗', { key, error });
    throw new StorageError(`檢查物件失敗：${key}`, 'DOWNLOAD_FAILED', { cause: error });
  }
}

/** 列出前綴底下所有物件 key（自動翻頁）。 */
export async function listFiles(prefix: string): Promise<string[]> {
  const keys: string[] = [];
  let continuationToken: string | undefined;

  try {
    do {
      const result = await s3.send(
        new ListObjectsV2Command({
          Bucket: BUCKET,
          Prefix: prefix.replace(/\/+$/, '') + '/',
          ContinuationToken: continuationToken,
          MaxKeys: 1000,
        }),
      );
      for (const item of result.Contents ?? []) {
        if (item.Key) keys.push(item.Key);
      }
      continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
    } while (continuationToken);

    return keys;
  } catch (error) {
    console.error('[storage] 列出物件失敗', { prefix, error });
    throw new StorageError(`列出物件失敗：${prefix}`, 'LIST_FAILED', { cause: error });
  }
}

/** 刪除整個前綴（例如清理失敗的部署或刪除專案）。 */
export async function deletePrefix(prefix: string): Promise<number> {
  const keys = await listFiles(prefix);
  if (keys.length === 0) return 0;

  try {
    for (let offset = 0; offset < keys.length; offset += 1000) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: BUCKET,
          Delete: { Objects: keys.slice(offset, offset + 1000).map((Key) => ({ Key })), Quiet: true },
        }),
      );
    }
    return keys.length;
  } catch (error) {
    console.error('[storage] 刪除物件失敗', { prefix, error });
    throw new StorageError(`刪除物件失敗：${prefix}`, 'DELETE_FAILED', { cause: error });
  }
}

/** 若 bucket 已綁定公開 CDN 網域，回傳可直接存取的 URL。 */
export function publicUrlFor(key: string): string | null {
  if (!env.STORAGE_PUBLIC_BASE_URL) return null;
  return `${env.STORAGE_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
}

/** 部署產物的 key 前綴慣例。 */
export function deploymentPrefix(projectId: string, deploymentId: string): string {
  return `${projectId}/${deploymentId}`;
}

/** 建置日誌的 key 慣例。 */
export function buildLogKey(projectId: string, deploymentId: string): string {
  return `_logs/${projectId}/${deploymentId}.log`;
}
