import { NextResponse, type NextRequest } from "next/server";
import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { safeEqual } from "@/lib/crypto";
import {
  createDeployment,
  runMockBuild,
  storagePathFor,
} from "@/lib/deployment";

export const runtime = "nodejs";

/**
 * POST /api/webhooks/github
 *
 * Receives GitHub webhook events. Verifies the HMAC-SHA256 signature, then (for
 * a `push` to the project's production branch) creates a `building` deployment
 * and kicks off a build. The build is mocked in Phase 2.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Read the RAW body — signature is computed over exact bytes.
    const rawBody = await req.text();

    // 2. Verify the signature header.
    const signature = req.headers.get("x-hub-signature-256");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing X-Hub-Signature-256 header." },
        { status: 401 },
      );
    }
    if (!verifySignature(rawBody, signature, env.GITHUB_WEBHOOK_SECRET)) {
      return NextResponse.json(
        { error: "Signature verification failed." },
        { status: 401 },
      );
    }

    // 3. Inspect the event type.
    const eventType = req.headers.get("x-github-event");
    if (eventType === "ping") {
      return NextResponse.json({ ok: true, pong: true });
    }
    if (eventType !== "push") {
      // Acknowledge non-push events so GitHub doesn't retry.
      return NextResponse.json({ ok: true, ignored: eventType });
    }

    // 4. Parse the push payload.
    const payload = JSON.parse(rawBody) as PushPayload;
    const repoId = payload.repository?.id;
    if (!repoId) {
      return NextResponse.json(
        { error: "Payload missing repository id." },
        { status: 400 },
      );
    }

    // ref looks like "refs/heads/main" -> extract the branch name.
    const pushedBranch = payload.ref?.replace("refs/heads/", "") ?? "";

    // 5. Find the project linked to this repo.
    const project = await db.query.projects.findFirst({
      where: eq(projects.github_repo_id, repoId),
    });
    if (!project) {
      // 202: accepted but nothing to do (repo isn't connected to a project).
      return NextResponse.json(
        { ok: true, message: "No project linked to this repository." },
        { status: 202 },
      );
    }

    // 6. Only deploy pushes to the production branch.
    if (pushedBranch !== project.production_branch) {
      return NextResponse.json({
        ok: true,
        message: `Ignoring push to '${pushedBranch}' (production branch is '${project.production_branch}').`,
      });
    }

    // 7. Create the deployment (building) with commit metadata.
    const headCommit = payload.head_commit;
    const deployment = await createDeployment({
      projectId: project.id,
      sourceType: "github_webhook",
      status: "building",
      commitHash: payload.after ?? headCommit?.id ?? null,
      commitMessage: headCommit?.message ?? null,
    });

    // 8. Kick off the (mock) build. Fire-and-forget: it manages its own state
    //    transitions and errors. We respond immediately so GitHub's delivery
    //    doesn't time out.
    const storagePath = storagePathFor(project.id, deployment.id);
    void runMockBuild({
      deploymentId: deployment.id,
      projectId: project.id,
      storagePath,
      delayMs: 3000,
    });

    return NextResponse.json(
      {
        ok: true,
        deploymentId: deployment.id,
        status: "building",
        branch: pushedBranch,
        commit: deployment.commit_hash,
      },
      { status: 202 },
    );
  } catch (error) {
    console.error("[api/webhooks/github] failed:", (error as Error).message);
    return NextResponse.json(
      { error: "Internal error handling webhook." },
      { status: 500 },
    );
  }
}

/**
 * Verify a GitHub HMAC-SHA256 signature ("sha256=...") against the raw body,
 * using a constant-time comparison.
 */
function verifySignature(
  body: string,
  signatureHeader: string,
  secret: string,
): boolean {
  try {
    const expected =
      "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    // Lengths must match for timingSafeEqual; safeEqual handles that.
    return safeEqual(signatureHeader, expected);
  } catch {
    return false;
  }
}

// --- Minimal typing for the slice of the push payload we use. ---
interface PushPayload {
  ref?: string;
  after?: string;
  repository?: { id?: number; full_name?: string };
  head_commit?: { id?: string; message?: string } | null;
}
