"use server";

import { getTranslations } from "next-intl/server";

import type { Framework } from "@/db/schema";
import {
  CLIPY_SYSTEM_PROMPT,
  FRAMEWORK_GUIDELINES,
  buildUserPrompt,
  buildFollowUpPrompt,
  draftPlanKeys,
} from "./prompts";

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type GenerateResult = {
  /** The assistant's user-facing reply (localized). */
  reply: string;
  /** Structured plan bullet points (localized). */
  plan: string[];
};

/**
 * Produce the assistant's reply for a build conversation.
 *
 * TODO(Step 5): replace the stubbed block below with a real call to the NVIDIA
 * model. The prompts are already assembled exactly as they'll be sent:
 *
 *   const completion = await nvidia.chat({
 *     model: env.NVIDIA_MODEL,
 *     messages: [{ role: "system", content: system }, ...history,
 *                { role: "user", content: userPrompt }],
 *   });
 *   return parseCompletion(completion);
 *
 * Everything above `--- STUB ---` is production-shaped and stays.
 */
export async function generateBuildReply(input: {
  idea: string;
  framework: Framework;
  history?: ChatTurn[];
  projectName?: string;
  isFollowUp?: boolean;
}): Promise<GenerateResult> {
  const { idea, framework, projectName, isFollowUp } = input;

  // Assemble the exact prompt payload the model will receive (used once wired).
  const system = `${CLIPY_SYSTEM_PROMPT}\n\n${FRAMEWORK_GUIDELINES[framework]}`;
  const userPrompt =
    isFollowUp && projectName
      ? buildFollowUpPrompt(idea, { projectName, framework })
      : buildUserPrompt(idea, framework);
  // Referenced so the assembled payload isn't tree-shaken away before wiring.
  void system;
  void userPrompt;

  // --- STUB (no network) -------------------------------------------------
  const t = await getTranslations("build");
  const plan = draftPlanKeys().map((k) => t(k));
  const reply = isFollowUp ? t("followUpReply") : t("assistantIntro");
  return { reply, plan };
  // --- end STUB ----------------------------------------------------------
}
