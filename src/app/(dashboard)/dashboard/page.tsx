import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ExternalLink, Rocket } from "lucide-react";

import { auth, signOut } from "@/lib/auth";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { env } from "@/env.mjs";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const myProjects = await db.query.projects.findMany({
    where: eq(projects.user_id, session.user.id),
    orderBy: [desc(projects.updated_at)],
    with: {
      deployments: {
        orderBy: (d, { desc: d2 }) => [d2(d.created_at)],
        limit: 1,
      },
    },
  });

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

      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-medium">Your projects</h2>
        <Link href="/dashboard/new">
          <Button size="sm">New project</Button>
        </Link>
      </div>

      {myProjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center text-muted-foreground">
          No projects yet. Create one to deploy your first site.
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
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{project.name}</span>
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
    </main>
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
      className={`rounded-full px-2 py-0.5 text-xs ${styles[status] ?? styles.none}`}
    >
      {status === "none" ? "no deploys" : status}
    </span>
  );
}
