import { eq } from "drizzle-orm";

import { db } from "@/db";
import {
  deployments,
  projects,
  type Deployment,
  type DeploymentStatus,
  type DeploymentSource,
} from "@/db/schema";

/**
 * Deployment engine — the abstraction over the `deployments` lifecycle.
 *
 * Phase 2 keeps the build step mocked; later phases will replace the mock with
 * a real Docker/edge build runner. The public API here (create / update /
 * promote) stays stable so callers (upload API, webhook API, future CLI) never
 * change.
 */

export interface CreateDeploymentInput {
  projectId: string;
  sourceType: DeploymentSource;
  commitHash?: string | null;
  commitMessage?: string | null;
  status?: DeploymentStatus; // defaults to "queued"
}

/**
 * Insert a new deployment row (default status "queued") and return it.
 */
export async function createDeployment(
  input: CreateDeploymentInput,
): Promise<Deployment> {
  try {
    const [row] = await db
      .insert(deployments)
      .values({
        project_id: input.projectId,
        source_type: input.sourceType,
        status: input.status ?? "queued",
        commit_hash: input.commitHash ?? null,
        commit_message: input.commitMessage ?? null,
      })
      .returning();

    if (!row) throw new Error("Insert returned no row.");
    return row;
  } catch (error) {
    console.error(
      `[deployment] createDeployment failed for project="${input.projectId}":`,
      (error as Error).message,
    );
    throw new Error("Failed to create deployment.");
  }
}

export interface UpdateDeploymentStatusInput {
  deploymentId: string;
  status: DeploymentStatus;
  storagePath?: string | null;
  buildLogsUrl?: string | null;
  durationMs?: number | null;
  errorMessage?: string | null;
}

/**
 * Update a deployment's status and optional metadata (storage path, logs,
 * duration, error). Returns the updated row.
 */
export async function updateDeploymentStatus(
  input: UpdateDeploymentStatusInput,
): Promise<Deployment> {
  try {
    const patch: Partial<typeof deployments.$inferInsert> = {
      status: input.status,
    };
    if (input.storagePath !== undefined) patch.storage_path = input.storagePath;
    if (input.buildLogsUrl !== undefined)
      patch.build_logs_url = input.buildLogsUrl;
    if (input.durationMs !== undefined) patch.duration_ms = input.durationMs;
    if (input.errorMessage !== undefined)
      patch.error_message = input.errorMessage;

    const [row] = await db
      .update(deployments)
      .set(patch)
      .where(eq(deployments.id, input.deploymentId))
      .returning();

    if (!row) throw new Error(`Deployment ${input.deploymentId} not found.`);
    return row;
  } catch (error) {
    console.error(
      `[deployment] updateDeploymentStatus failed for "${input.deploymentId}":`,
      (error as Error).message,
    );
    throw new Error("Failed to update deployment status.");
  }
}

/**
 * Point a project's live production traffic at a deployment's storage path.
 * Called once a deployment reaches "ready".
 */
export async function promoteDeployment(
  projectId: string,
  storagePath: string,
): Promise<void> {
  try {
    await db
      .update(projects)
      .set({ current_deployment_path: storagePath })
      .where(eq(projects.id, projectId));
  } catch (error) {
    console.error(
      `[deployment] promoteDeployment failed for project="${projectId}":`,
      (error as Error).message,
    );
    throw new Error("Failed to promote deployment.");
  }
}

/**
 * Build the canonical storage prefix for a deployment's artifacts.
 * Format: `<project_id>/<deployment_id>`
 */
export function storagePathFor(
  projectId: string,
  deploymentId: string,
): string {
  return `${projectId}/${deploymentId}`;
}

/**
 * MOCK build runner (Phase 2 placeholder).
 *
 * Simulates a build by waiting, then marking the deployment ready and promoting
 * it. In a later phase this is replaced by a real queue + Docker/edge builder.
 * Safe to fire-and-forget; it owns its own error handling and will flip the
 * deployment to "error" on failure.
 */
export async function runMockBuild(options: {
  deploymentId: string;
  projectId: string;
  storagePath: string;
  delayMs?: number;
}): Promise<void> {
  const startedAt = Date.now();
  try {
    await updateDeploymentStatus({
      deploymentId: options.deploymentId,
      status: "building",
    });

    await new Promise((resolve) => setTimeout(resolve, options.delayMs ?? 3000));

    await updateDeploymentStatus({
      deploymentId: options.deploymentId,
      status: "ready",
      storagePath: options.storagePath,
      durationMs: Date.now() - startedAt,
    });
    await promoteDeployment(options.projectId, options.storagePath);
  } catch (error) {
    console.error(
      `[deployment] mock build failed for "${options.deploymentId}":`,
      (error as Error).message,
    );
    await updateDeploymentStatus({
      deploymentId: options.deploymentId,
      status: "error",
      durationMs: Date.now() - startedAt,
      errorMessage: (error as Error).message.slice(0, 500),
    }).catch(() => {
      /* swallow — we already logged the primary failure */
    });
  }
}
