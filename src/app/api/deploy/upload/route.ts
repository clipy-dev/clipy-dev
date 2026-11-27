import { NextResponse, type NextRequest } from "next/server";
import { mkdtemp, rm, readdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, normalize, sep } from "node:path";
import AdmZip from "adm-zip";

import { env } from "@/env.mjs";
import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { projects } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  createDeployment,
  updateDeploymentStatus,
  promoteDeployment,
  storagePathFor,
} from "@/lib/deployment";
import { uploadDirectory } from "@/lib/storage";

export const runtime = "nodejs";
// ZIP can be large; allow the body and give the handler room to work.
export const maxDuration = 300;

const MAX_ZIP_BYTES = 100 * 1024 * 1024; // 100 MB

/**
 * POST /api/deploy/upload
 *
 * multipart/form-data:
 *   - projectId: string   (the project to deploy to; must belong to the user)
 *   - file:      File      (a .zip of the site/app)
 *
 * Flow: auth -> ownership check -> stage zip -> extract (zip-slip safe) ->
 * validate -> upload to object storage -> mark ready -> promote -> respond.
 */
export async function POST(req: NextRequest) {
  // 1. Authentication
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let tempDir: string | null = null;
  let deploymentId: string | null = null;
  const startedAt = Date.now();

  try {
    // 2. Parse the multipart body
    const formData = await req.formData();
    const projectId = formData.get("projectId");
    const file = formData.get("file");

    if (typeof projectId !== "string" || !projectId) {
      return NextResponse.json(
        { error: "Missing 'projectId'." },
        { status: 400 },
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing 'file' (expected a ZIP upload)." },
        { status: 400 },
      );
    }
    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, {
        status: 400,
      });
    }
    if (file.size > MAX_ZIP_BYTES) {
      return NextResponse.json(
        { error: "ZIP exceeds the 100 MB limit." },
        { status: 413 },
      );
    }

    // 3. Ownership check — the project must belong to the authenticated user.
    const project = await db.query.projects.findFirst({
      where: and(
        eq(projects.id, projectId),
        eq(projects.user_id, session.user.id),
      ),
    });
    if (!project) {
      // 404 (not 403) to avoid leaking existence of other users' projects.
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    // 4. Create the deployment record (queued -> building).
    const deployment = await createDeployment({
      projectId: project.id,
      sourceType: "manual_zip",
      status: "building",
    });
    deploymentId = deployment.id;

    // 5. Stage + extract the ZIP into an isolated temp dir (zip-slip safe).
    tempDir = await mkdtemp(join(tmpdir(), `clipy-${deployment.id}-`));
    const buffer = Buffer.from(await file.arrayBuffer());

    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();
    if (entries.length === 0) {
      throw new DeployError("ZIP archive is empty.", 400);
    }

    const resolvedRoot = normalize(tempDir + sep);
    for (const entry of entries) {
      if (entry.isDirectory) continue;
      // Guard against path traversal ("zip slip").
      const target = normalize(join(tempDir, entry.entryName));
      if (!target.startsWith(resolvedRoot)) {
        throw new DeployError(
          `Unsafe path in archive: ${entry.entryName}`,
          400,
        );
      }
    }
    zip.extractAllTo(tempDir, /* overwrite */ true);

    // Many zips wrap everything in a single top-level folder; unwrap it.
    const contentRoot = await resolveContentRoot(tempDir);

    // 6. Validate the bundle (needs index.html OR package.json).
    const files = await readdir(contentRoot);
    const hasIndex = files.includes("index.html");
    const hasPackageJson = files.includes("package.json");
    if (!hasIndex && !hasPackageJson) {
      throw new DeployError(
        "Invalid bundle: expected an index.html or package.json at the root.",
        422,
      );
    }

    // 7. Upload everything to object storage under <project>/<deployment>/.
    const storagePath = storagePathFor(project.id, deployment.id);
    const { uploaded, totalBytes } = await uploadDirectory(
      contentRoot,
      storagePath,
    );

    // 8. Mark ready + promote to production.
    await updateDeploymentStatus({
      deploymentId: deployment.id,
      status: "ready",
      storagePath,
      durationMs: Date.now() - startedAt,
    });
    await promoteDeployment(project.id, storagePath);

    // 9. Respond with the live URL.
    const url = projectUrl(project.subdomain, project.custom_domain);
    return NextResponse.json(
      {
        deploymentId: deployment.id,
        status: "ready",
        url,
        storagePath,
        files: uploaded.length,
        totalBytes,
      },
      { status: 201 },
    );
  } catch (error) {
    const status = error instanceof DeployError ? error.status : 500;
    const message =
      error instanceof DeployError
        ? error.message
        : "Internal error during deployment.";
    console.error("[api/deploy/upload] failed:", (error as Error).message);

    // Best-effort: flip the deployment to "error" so the UI reflects reality.
    if (deploymentId) {
      await updateDeploymentStatus({
        deploymentId,
        status: "error",
        durationMs: Date.now() - startedAt,
        errorMessage: message.slice(0, 500),
      }).catch(() => undefined);
    }
    return NextResponse.json({ error: message }, { status });
  } finally {
    // 10. Always clean up the temp directory.
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}

/** Typed error carrying an HTTP status for clean client responses. */
class DeployError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "DeployError";
  }
}

/**
 * If the extracted output is a single wrapper directory (common with GitHub /
 * macOS zips), descend into it so the deployable root is correct.
 */
async function resolveContentRoot(dir: string): Promise<string> {
  const entries = (await readdir(dir)).filter((n) => n !== "__MACOSX");
  if (entries.length === 1) {
    const only = join(dir, entries[0]!);
    const info = await stat(only);
    if (info.isDirectory()) return only;
  }
  return dir;
}

function projectUrl(subdomain: string, customDomain: string | null): string {
  if (customDomain) return `https://${customDomain}`;
  return `https://${subdomain}.${env.NEXT_PUBLIC_ROOT_DOMAIN}`;
}
