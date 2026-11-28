import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import {
  ExternalLink,
  Rocket,
  FolderGit2,
  Boxes,
  CheckCircle2,
  Activity,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import { auth, signOut } from "@/lib/auth";
import { db } from "@/db";
import { projects, deployments } from "@/db/schema";
import { env } from "@/env.mjs";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  // Projects with their latest deployment (for status badges).
  const myProjects = await db.query.projects.findMany({
    where: eq(projects.user_id, userId),
    orderBy: [desc(projects.updated_at)],
    with: {
      deployments: {
        orderBy: (d, { desc: d2 }) => [d2(d.created_at)],
        limit: 1,
      },
    },
  });

  // Deployment status breakdown across all the user's projects.
  const statusRows = await db
    .select({
      status: deployments.status,
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(deployments)
    .innerJoin(projects, eq(deployments.project_id, projects.id))
    .where(eq(projects.user_id, userId))
    .groupBy(deployments.status);

  const totalDeployments = statusRows.reduce((n, r) => n + r.count, 0);
  const readyDeployments =
    statusRows.find((r) => r.status === "ready")?.count ?? 0;
  const successRate =
    totalDeployments > 0
      ? Math.round((readyDeployments / totalDeployments) * 100)
      : 0;

  // Recent deployment activity (joined with project info).
  const recent = await db
    .select({
      id: deployments.id,
      status: deployments.status,
      sourceType: deployments.source_type,
      commitHash: deployments.commit_hash,
      durationMs: deployments.duration_ms,
      createdAt: deployments.created_at,
      projectId: projects.id,
      projectName: projects.name,
    })
    .from(deployments)
    .innerJoin(projects, eq(deployments.project_id, projects.id))
    .where(eq(projects.user_id, userId))
    .orderBy(desc(deployments.created_at))
    .limit(6);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Rocket className="size-5" />
          <h1 className="text-lg font-semibold">Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {session.user.email}
            <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs uppercase">
              {session.user.plan}
            </span>
          </span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <Button variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      {/* Build-with-AI banner */}
      <Link
        href="/build"
        className="group mb-8 flex items-center justify-between gap-4 rounded-2xl border border-border bg-gradient-to-br from-brand/10 to-transparent p-6 transition-colors hover:border-brand/40"
      >
        <div className="flex items-center gap-4">
          <div className="flex size-11 items-center justify-center rounded-xl bg-brand/15 text-brand">
            <Sparkles className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">Build a new app with AI</h2>
            <p className="text-sm text-muted-foreground">
              Describe what you want to make — Clipy scaffolds and deploys it.
            </p>
          </div>
        </div>
        <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
      </Link>

      {/* Stat cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={<FolderGit2 className="size-4" />}
          label="Projects"
          value={myProjects.length}
        />
        <Stat
          icon={<Boxes className="size-4" />}
          label="Deployments"
          value={totalDeployments}
        />
        <Stat
          icon={<CheckCircle2 className="size-4" />}
          label="Ready"
          value={readyDeployments}
        />
        <Stat
          icon={<Activity className="size-4" />}
          label="Success rate"
          value={`${successRate}%`}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Projects */}
        <section className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Your projects</h2>
            <Link href="/dashboard/new">
              <Button size="sm" variant="outline">
                New project
              </Button>
            </Link>
          </div>

          {myProjects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
              No projects yet.{" "}
              <Link href="/build" className="text-brand underline">
                Build one with AI
              </Link>{" "}
              or{" "}
              <Link href="/dashboard/new" className="underline">
                create manually
              </Link>
              .
            </div>
          ) : (
            <ul className="space-y-3">
              {myProjects.map((project) => {
                const latest = project.deployments[0];
                const url = project.custom_domain
                  ? `https://${project.custom_domain}`
                  : `https://${project.subdomain}.${env.NEXT_PUBLIC_ROOT_DOMAIN}`;
                return (
                  <li
                    key={project.id}
                    className="flex items-center justify-between rounded-lg border border-border p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">
                          {project.name}
                        </span>
                        <StatusBadge status={latest?.status ?? "none"} />
                      </div>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                      >
                        {url.replace("https://", "")}
                        <ExternalLink className="size-3" />
                      </a>
                    </div>
                    <Link href={`/dashboard/${project.id}`}>
                      <Button variant="ghost" size="sm">
                        Manage
                      </Button>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Activity feed */}
        <section className="lg:col-span-2">
          <h2 className="mb-4 font-medium">Recent activity</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deployments yet.</p>
          ) : (
            <ul className="space-y-2">
              {recent.map((d) => (
                <li
                  key={d.id}
                  className="rounded-md border border-border p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/dashboard/${d.projectId}`}
                      className="truncate font-medium hover:underline"
                    >
                      {d.projectName}
                    </Link>
                    <StatusBadge status={d.status} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{d.sourceType.replace("_", " ")}</span>
                    <span>
                      {d.durationMs ? formatDuration(d.durationMs) : "—"}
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

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ready: "bg-green-500/15 text-green-500",
    building: "bg-blue-500/15 text-blue-500",
    queued: "bg-yellow-500/15 text-yellow-500",
    error: "bg-red-500/15 text-red-500",
    canceled: "bg-muted text-muted-foreground",
    none: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${styles[status] ?? styles.none}`}
    >
      {status === "none" ? "no deploys" : status}
    </span>
  );
}
