import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/lib/auth";
import { env } from "@/env.mjs";
import { Button } from "@/components/ui/button";
import { createProjectAction } from "../actions";

export const metadata = { title: "New project" };

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { error } = await searchParams;

  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>

      <h1 className="text-2xl font-semibold">Create a new project</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Give it a name — you can deploy a ZIP or connect GitHub next.
      </p>

      {error === "name-required" && (
        <p className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          Project name is required.
        </p>
      )}

      <form action={createProjectAction} className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            Project name
          </label>
          <input id="name" name="name" required placeholder="My cool app" className={inputClass} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="subdomain" className="text-sm font-medium">
            Subdomain <span className="text-muted-foreground">(optional)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id="subdomain"
              name="subdomain"
              placeholder="my-cool-app"
              className={inputClass}
            />
            <span className="shrink-0 text-sm text-muted-foreground">
              .{env.NEXT_PUBLIC_ROOT_DOMAIN}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Leave blank to generate one from the project name.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="framework" className="text-sm font-medium">
            Framework
          </label>
          <select id="framework" name="framework" className={inputClass} defaultValue="static">
            <option value="static">Static (HTML/CSS/JS)</option>
            <option value="nextjs">Next.js</option>
            <option value="react">React</option>
            <option value="vue">Vue</option>
            <option value="svelte">Svelte</option>
            <option value="astro">Astro</option>
            <option value="node">Node</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="build_command" className="text-sm font-medium">
              Build command
            </label>
            <input id="build_command" name="build_command" placeholder="npm run build" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="output_directory" className="text-sm font-medium">
              Output directory
            </label>
            <input id="output_directory" name="output_directory" placeholder="dist" className={inputClass} />
          </div>
        </div>

        <Button type="submit" className="w-full">
          Create project
        </Button>
      </form>
    </main>
  );
}
