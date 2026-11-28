"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ArrowUp, Sparkles, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { generateBuildReply } from "@/lib/ai/generate";
import type { Framework } from "@/db/schema";

type Message = { role: "user" | "assistant"; text: string };

/**
 * In-project build chat. Mirrors the landing /build chat but continues an
 * existing project: follow-up messages go through `generateBuildReply` (the
 * stubbed generator) which is the seam for the real model. Conversation is
 * ephemeral until a messages table is added.
 */
export function WorkspaceChat({
  projectName,
  framework,
}: {
  projectName: string;
  framework: Framework;
}) {
  const t = useTranslations("workspace");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: t("chatIntro") },
  ]);
  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function send() {
    const text = input.trim();
    if (!text || isPending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    startTransition(async () => {
      const { reply, plan } = await generateBuildReply({
        idea: text,
        framework,
        projectName,
        isFollowUp: true,
      });
      const body = `${reply}\n${plan.map((p) => `• ${p}`).join("\n")}`;
      setMessages((m) => [...m, { role: "assistant", text: body }]);
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto p-4"
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${
                m.role === "user"
                  ? "bg-brand text-brand-foreground"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              {m.role === "assistant" && (
                <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles className="size-3.5" />
                  Clipy
                </div>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {isPending && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-secondary px-4 py-3">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-1.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder={t("chatPlaceholder")}
            className="max-h-32 min-h-[36px] w-full resize-none bg-transparent px-2 py-1.5 text-sm outline-none"
          />
          <Button
            size="icon"
            onClick={send}
            disabled={!input.trim() || isPending}
            aria-label={t("send")}
          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
