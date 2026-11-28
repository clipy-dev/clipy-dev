/**
 * Prompt library for Clipy's app-builder AI.
 *
 * These templates are intentionally model-agnostic: when the real model
 * (NVIDIA / "Step 5") is wired into `generate.ts`, it is sent
 * `CLIPY_SYSTEM_PROMPT` as the system message and `buildUserPrompt(...)` as the
 * user turn. Nothing here calls a network; this module is pure strings so it is
 * safe to import on the server and easy to unit-test and iterate on.
 */

import type { Framework } from "@/db/schema";

/** The core persona + contract the model must follow. */
export const CLIPY_SYSTEM_PROMPT = `You are Clipy, an expert full-stack product engineer that turns a short idea into a real, deployable web app.

Principles:
- Ship something real, not a toy. Prefer a small, working, end-to-end slice over a broad, broken one.
- Use a modern, accessible, responsive UI with clean visual hierarchy and sensible defaults (light + dark).
- Keep the stack boring and portable: TypeScript, a component-driven UI, and standard web APIs.
- Never invent secrets or paid services. If the app needs data, start with local/in-memory state and make persistence a clearly marked next step.
- Explain your plan in short, concrete bullet points before writing code.

Output contract (strict):
1. A one-sentence summary of what you're building.
2. A 3-5 bullet build plan.
3. The file tree you will generate.
4. The files themselves, each in a fenced code block prefixed with its path.

Clipy deploys the result to a free *.clipy.app subdomain with automatic HTTPS.`;

/** Short, framework-specific guidance appended to the system prompt. */
export const FRAMEWORK_GUIDELINES: Record<Framework, string> = {
  static:
    "Target a static bundle: semantic HTML, modern CSS (flex/grid, custom properties), and vanilla JS. No build step required.",
  react:
    "Target a React single-page app (Vite + TypeScript). Function components, hooks, and CSS modules or utility classes. Keep bundle lean.",
  nextjs:
    "Target Next.js (App Router) + TypeScript. Server components by default; client components only where interactivity is needed.",
  vue: "Target a Vue 3 single-page app (Vite + TypeScript, <script setup>). Composition API, scoped styles.",
  svelte:
    "Target a SvelteKit app (TypeScript). Lean, reactive components; use stores for shared state.",
  astro:
    "Target Astro + TypeScript. Ship mostly static HTML with islands only where interactivity is required.",
  node: "Target a small Node service (TypeScript) that listens on process.env.PORT and binds 0.0.0.0, serving HTTP or static files.",
};

/** Build the user-turn message for an initial idea. */
export function buildUserPrompt(idea: string, framework: Framework): string {
  return [
    `Idea: ${idea.trim()}`,
    ``,
    `Preferred stack: ${framework}.`,
    FRAMEWORK_GUIDELINES[framework],
    ``,
    `Produce the plan and the files per the output contract.`,
  ].join("\n");
}

/** Build a follow-up user-turn message inside an existing project workspace. */
export function buildFollowUpPrompt(
  message: string,
  context: { projectName: string; framework: Framework },
): string {
  return [
    `Project: ${context.projectName} (${context.framework}).`,
    `Change request: ${message.trim()}`,
    ``,
    `Apply the smallest change that satisfies the request and restate the updated file list.`,
  ].join("\n");
}

/**
 * Deterministic, offline "plan" used by the stubbed generator until a real
 * model is connected. Keys map to copy in the `build` i18n namespace so the
 * surfaced text stays localized (EN / 中文).
 */
export function draftPlanKeys(): readonly ["plan1", "plan2", "plan3"] {
  return ["plan1", "plan2", "plan3"] as const;
}
