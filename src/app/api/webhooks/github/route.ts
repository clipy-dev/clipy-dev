import { createHmac } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { db } from '@/db';
import { projects } from '@/db/schema';
import { env } from '@/env';
import {
  createDeployment,
  findActiveDeploymentForCommit,
  markFailed,
  promoteDeployment,
  updateDeploymentStatus,
} from '@/lib/deployment';
import { safeCompare } from '@/lib/crypto';

/**
 * POST /api/webhooks/github
 *
 * 接收 GitHub 的 push 事件並觸發部署。
 *
 * 1. 驗證 `X-Hub-Signature-256`（HMAC-SHA256，GITHUB_WEBHOOK_SECRET）
 * 2. 僅處理 `push` 事件、且分支符合專案的 production_branch
 * 3. 以 repo id 反查專案、建立 `building` 部署
 * 4. 執行 Mock Build（第二階段），未來串接真實 Builder
 */
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: Request) {
  // ---------- 1. HMAC 簽章驗證 ----------
  const signatureHeader = request.headers.get('x-hub-signature-256');
  const deliveryId = request.headers.get('x-github-delivery');
  const event = request.headers.get('x-github-event');

  // 必須用原始 body 算 HMAC，不能用 request.json() 之後再序列化。
  const rawBody = await request.text();

  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return webhookError(401, '缺少或格式錯誤的 X-Hub-Signature-256。');
  }

  if (!env.GITHUB_WEBHOOK_SECRET) {
    return webhookError(503, 'GITHUB_WEBHOOK_SECRET 未設定。');
  }
  const expected = `sha256=${createHmac('sha256', env.GITHUB_WEBHOOK_SECRET).update(rawBody).digest('hex')}`;
  if (!safeCompare(signatureHeader, expected)) {
    console.warn('[webhook/github] 簽章驗證失敗', { deliveryId });
    return webhookError(401, '簽章驗證失敗。');
  }

  // ---------- 2. 事件過濾 ----------
  if (event === 'ping') {
    return NextResponse.json({ ok: true, message: 'pong' });
  }
  if (event !== 'push') {
    // 其他事件（PR、issue 等）暫時忽略但要回 200，避免 GitHub 重送。
    return NextResponse.json({ ok: true, message: `已忽略事件：${event}` });
  }

  let payload: GithubPushPayload;
  try {
    payload = JSON.parse(rawBody) as GithubPushPayload;
  } catch (error) {
    console.error('[webhook/github] JSON 解析失敗', error);
    return webhookError(400, '無法解析 webhook payload。');
  }

  // 刪除分支事件（after 為全 0）直接忽略。
  if (/^0+$/.test(payload.after ?? '')) {
    return NextResponse.json({ ok: true, message: '已忽略刪除分支事件' });
  }

  const branch = payload.ref?.replace(/^refs\/heads\//, '');
  if (!branch) return webhookError(400, '無法解析分支名稱。');

  const repoId = payload.repository?.id;
  if (!repoId) return webhookError(400, '無法取得 repository id。');

  // ---------- 3. 找到對應專案 ----------
  const project = await db.query.projects.findFirst({
    where: eq(projects.githubRepoId, repoId),
  });

  if (!project) {
    // 專案可能已解除綁定；回 200 讓 GitHub 停止重送。
    console.info('[webhook/github] 找不到對應專案', { repoId, deliveryId });
    return NextResponse.json({ ok: true, message: '目前沒有專案對應這個 repo。' });
  }

  if (branch !== project.productionBranch) {
    return NextResponse.json({
      ok: true,
      message: `分支 ${branch} 非 production_branch（${project.productionBranch}），已略過。`,
    });
  }

  // ---------- 去重 ----------
  const existing = await findActiveDeploymentForCommit(project.id, payload.after);
  if (existing) {
    console.info('[webhook/github] 相同 commit 已有部署，略過', {
      projectId: project.id,
      deploymentId: existing.id,
      commit: payload.after,
    });
    return NextResponse.json({
      ok: true,
      message: '相同 commit 已有部署紀錄。',
      deploymentId: existing.id,
    });
  }

  // ---------- 4. 建立並執行 Mock Build ----------
  const headCommit = payload.head_commit ?? null;
  const deployment = await createDeployment({
    projectId: project.id,
    sourceType: 'github_webhook',
    status: 'building',
    commitHash: payload.after,
    commitMessage: headCommit?.message ?? null,
    commitAuthor: headCommit?.author?.name ?? headCommit?.author?.email ?? payload.pusher?.name ?? null,
    branch,
  });

  // 非同步跑 mock build，避免佔用 webhook 的回應時間；
  // GitHub 若在 10 秒內收不到 2xx 會視為失敗並重送。
  void runMockBuild(project.id, deployment.id).catch((error) => {
    console.error('[webhook/github] mock build 執行時出錯', { deploymentId: deployment.id, error });
  });

  return NextResponse.json({
    ok: true,
    message: '已排程部署。',
    deploymentId: deployment.id,
  });
}

/**
 * Mock Build：模擬 3 秒建置，然後將部署標記為 ready。
 *
 * TODO(Phase 3)：
 *   - 取代成實際的 Docker / Firecracker 建置流程
 *   - 從 GitHub 下載 tarball、安裝相依套件、執行 build command
 *   - 將 output_directory 的內容透過 uploadDirectory 推到 S3/R2
 */
async function runMockBuild(projectId: string, deploymentId: string): Promise<void> {
  const startedAt = Date.now();
  try {
    await new Promise((resolve) => setTimeout(resolve, 3_000));

    const ready = await updateDeploymentStatus(deploymentId, 'ready', {
      durationMs: Date.now() - startedAt,
      // Mock：沒有真的上傳，storagePath 保留為建立時產生的占位路徑。
    });
    await promoteDeployment(projectId, ready);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await markFailed(deploymentId, `Mock build failed: ${message}`).catch(() => undefined);
  }
}

function webhookError(status: number, message: string) {
  return NextResponse.json({ ok: false, error: { code: 'WEBHOOK_ERROR', message } }, { status });
}

// ---------------------------------------------------------------------------
// GitHub push payload 型別（只列出用到的欄位）
// ---------------------------------------------------------------------------

interface GithubPushPayload {
  ref: string;
  before: string;
  after: string;
  pusher?: { name?: string; email?: string };
  repository?: { id: number; full_name: string };
  head_commit?: {
    id: string;
    message: string;
    author?: { name?: string; email?: string };
  } | null;
}
