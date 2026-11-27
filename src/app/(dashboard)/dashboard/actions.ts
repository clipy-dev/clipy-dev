"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { projects, type Framework } from "@/db/schema";
import { slugifySubdomain } from "@/lib/utils";
import { prefixedId } from "@/db/schema/_shared";

const FRAMEWORKS: Framework[] = [
  "static",
  "nextjs",
  "react",
  "vue",
  "svelte",
  "astro",
  "node",
];

/** Ensure the subdomain is unique, appending a short suffix if needed. */
async function uniqueSubdomain(base: string): Promise<string> {
  const root = slugifySubdomain(base) || "site";
  let candidate = root;
  for (let i = 0; i < 5; i++) {
    const existing = await db.query.projects.findFirst({
      where: eq(projects.subdomain, candidate),
      columns: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${root}-${prefixedId("x").slice(2, 7)}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/**
 * Server action: create a new project for the signed-in user, then redirect to
 * its detail page.
 */
export async function createProjectAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const name = String(formData.get("name") ?? "").trim();
  const frameworkInput = String(formData.get("framework") ?? "static");
  const framework: Framework = FRAMEWORKS.includes(frameworkInput as Framework)
    ? (frameworkInput as Framework)
    : "static";

  if (!name) {
    redirect("/dashboard/new?error=name-required");
  }

  const subdomain = await uniqueSubdomain(
    String(formData.get("subdomain") || name),
  );

  const [project] = await db
    .insert(projects)
    .values({
      user_id: session.user.id,
      name,
      subdomain,
      framework,
      build_command: String(formData.get("build_command") || "") || null,
      output_directory: String(formData.get("output_directory") || "") || null,
    })
    .returning({ id: projects.id });

  redirect(`/dashboard/${project!.id}`);
}

/** Server action: delete a project the user owns. */
export async function deleteProjectAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const projectId = String(formData.get("projectId") ?? "");
  if (projectId) {
    await db
      .delete(projects)
      .where(
        and(eq(projects.id, projectId), eq(projects.user_id, session.user.id)),
      );
  }
  redirect("/dashboard");
}
