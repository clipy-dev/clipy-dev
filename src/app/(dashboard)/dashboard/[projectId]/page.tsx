import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink, GitCommit } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { projects, deployments } from "@/db/schema";
import { env } from "@/env.mjs";
import { Button } from "@/components/ui/button";
import { DeployUploadForm } from "@/components/forms/deploy-upload-form";
import { formatDuration } from "@/lib/utils";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { projectId } = await params;

  const project = await db.query.projects.findFirst({
    where: and(
      eq(projects.id, projectId),
      eq(projects.user_id, session.user.id),
    ),
  });
  if (!project) notFound();

  const recentDeployments = await db.query.deployments.findMany({
    where: eq(deployments.project_id, project.id),
    orderBy: [desc(deployments.created_at)],
    limit: 20,
  });

  const url = project.custom_domain
    ? `https://${project.custom_domain}`
    : `https://${project.subdomain}.${env.NEXT_PUBLIC_ROOT_DOMAIN}`;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>

      <header className="mb-8">
        <h1 className="text-2xl font-semibold">{project.name}</h1>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          {url.replace("https://", "")}
          <ExternalLink className="size-3" />
        </a>
      </header>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-medium">Deploy a new version</h2>
          <DeployUploadForm projectId={project.id} />
        </section>

        <section>
          <h2 className="mb-3 font-medium">Recent deployments</h2>
          {recentDeployments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deployments yet.</p>
          ) : (
            <ul className="space-y-2">
              {recentDeployments.map((d) => (
                <li
                  key={d.id}
                  className="rounded-md border border-border p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted-foreground">
                      {d.id}
                    </span>
                    <span className="capitalize">{d.status}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      {d.commit_hash ? (
                        <>
                          <GitCommit className="size-3" />
                          {d.commit_hash.slice(0, 7)}
                        </>
                      ) : (
                        d.source_type
                      )}
                    </span>
                    <span>
                      {d.duration_ms ? formatDuration(d.duration_ms) : "—"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
