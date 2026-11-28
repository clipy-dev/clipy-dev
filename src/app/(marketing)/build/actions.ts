"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { projects, type Framework } from "@/db/schema";
import { slugifySubdomain } from "@/lib/utils";
import { prefixedId } from "@/db/schema/_shared";

/**
 * Guess a sensible framework preset from the free-text build prompt. This is a
 * lightweight heuristic until the real AI model (NVIDIA / Step 5) generates the
 * scaffold and reports the stack it chose.
 */
function guessFramework(prompt: string): Framework {
  const p = prompt.toLowerCase();
  if (p.includes("next")) return "nextjs";
  if (p.includes("vue") || p.includes("nuxt")) return "vue";
  if (p.includes("svelte")) return "svelte";
  if (p.includes("astro")) return "astro";
  if (p.includes("static") || p.includes("landing") || p.includes("html"))
    return "static";
  // Lovable-style default: a React single-page app.
  return "react";
}

/** Derive a short, human project name from the first line of the prompt. */
function deriveName(prompt: string): string {
  const firstLine = prompt.trim().split(/\r?\n/)[0] ?? prompt.trim();
  const clean = firstLine.replace(/\s+/g, " ").trim();
  if (!clean) return "My Clipy app";
  // Cap length so the dashboard stays tidy.
  return clean.length > 60 ? `${clean.slice(0, 57)}…` : clean;
}

/** Ensure the subdomain is unique, appending a short suffix if needed. */
async function uniqueSubdomain(base: string): Promise<string> {
  const root = slugifySubdomain(base) || "app";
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
 * Server action invoked from the Build chat. Turns a natural-language idea into
 * a real project row owned by the signed-in user, then drops them into the
 * project's dashboard. The AI code generation itself is deferred (Step 5), so
 * for now this wires the conversation straight through to project creation.
 */
export async function createProjectFromPrompt(prompt: string): Promise<void> {
  const idea = (prompt ?? "").trim();

  const session = await auth();
  if (!session?.user?.id) {
    // Preserve the idea so the Build page can restore it after sign-in.
    const q = idea ? `?idea=${encodeURIComponent(idea.slice(0, 500))}` : "";
    redirect(`/login${q}`);
  }

  if (!idea) redirect("/build");

  const name = deriveName(idea);
  const framework = guessFramework(idea);
  const subdomain = await uniqueSubdomain(name);

  const [project] = await db
    .insert(projects)
    .values({
      user_id: session.user.id,
      name,
      subdomain,
      framework,
    })
    .returning({ id: projects.id });

  redirect(`/dashboard/${project!.id}?from=build`);
}
