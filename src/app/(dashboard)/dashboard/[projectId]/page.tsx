import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink, GitCommit, Trash2 } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { projects, deployments } from "@/db/schema";
import { env } from "@/env.mjs";
import { Button } from "@/components/ui/button";
import { DeployUploadForm } from "@/components/forms/deploy-upload-form";
import { WorkspaceChat } from "@/components/build/workspace-chat";
import { formatDuration } from "@/lib/utils";
import { deleteProjectAction } from "../actions";

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const t = await getTranslations("workspace");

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

  const isLive =
    !!project.current_deployment_path ||
    recentDeployments.some((d) => d.status === "ready");

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> {t("back")}
          </Link>
          <div className="h-5 w-px bg-border" />
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{project.name}</h1>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              {project.framework}
            </span>
            {isLive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                {t("live")}
              </span>
            )}
          </div>
        </div>
        <a href={url} target="_blank" rel="noreferrer">
          <Button variant="outline" size="sm" className="gap-2">
            <ExternalLink className="size-4" />
            {t("openSite")}
          </Button>
        </a>
      </div>

      {/* Workspace: chat | preview */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Chat */}
        <section className="lg:col-span-2">
          <div className="flex h-[70vh] flex-col overflow-hidden rounded-2xl border border-border">
            <div className="border-b border-border px-4 py-3 text-sm font-medium">
              {t("chatTitle")}
            </div>
            <WorkspaceChat
              projectName={project.name}
              framework={project.framework}
            />
          </div>
        </section>

        {/* Preview + deploy */}
        <section className="space-y-6 lg:col-span-3">
          <div className="overflow-hidden rounded-2xl border border-border">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <span className="text-sm font-medium">{t("preview")}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {url.replace("https://", "")}
              </span>
            </div>
            {isLive ? (
              <iframe
                src={url}
                title={project.name}
                className="h-[48vh] w-full bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms"
              />
            ) : (
              <div className="flex h-[48vh] flex-col items-center justify-center bg-secondary/30 text-center">
                <p className="font-medium">{t("previewEmpty")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("previewEmptyHint")}
                </p>
              </div>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="mb-3 text-sm font-medium">{t("deployTitle")}</h2>
              <DeployUploadForm projectId={project.id} />
            </div>
            <div>
              <h2 className="mb-3 text-sm font-medium">{t("recentDeploys")}</h2>
              {recentDeployments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("noDeploys")}
                </p>
              ) : (
                <ul className="space-y-2">
                  {recentDeployments.slice(0, 6).map((d) => (
                    <li
                      key={d.id}
                      className="rounded-md border border-border p-3 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                          {d.commit_hash ? (
                            <>
                              <GitCommit className="size-3" />
                              {d.commit_hash.slice(0, 7)}
                            </>
                          ) : (
                            d.source_type
                          )}
                        </span>
                        <span className="capitalize">{d.status}</span>
                      </div>
                      <div className="mt-1 text-right text-xs text-muted-foreground">
                        {d.duration_ms ? formatDuration(d.duration_ms) : "—"}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Danger zone */}
          <div className="rounded-2xl border border-destructive/30 p-5">
            <h2 className="text-sm font-medium text-destructive">
              {t("deleteTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("deleteBody")}
            </p>
            <form action={deleteProjectAction} className="mt-4">
              <input type="hidden" name="projectId" value={project.id} />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
                {t("deleteCta")}
              </Button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
