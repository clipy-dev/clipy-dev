"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ArrowUp, Sparkles, Rocket, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createProjectFromPrompt } from "@/app/(marketing)/build/actions";

type Message = { role: "user" | "assistant"; text: string };

/**
 * Lovable-style build chat. The first message turns into a short planning reply
 * (currently a canned stub — the real NVIDIA model lands in Step 5) and surfaces
 * a "Create this project" action that wires straight through to a real project.
 */
export function BuildChat({ initialIdea = "" }: { initialIdea?: string }) {
  const t = useTranslations("build");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState(initialIdea);
  const [idea, setIdea] = useState("");
  const [isPending, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function send() {
    const text = input.trim();
    if (!text || isPending) return;
    setIdea(text);
    setMessages([
      { role: "user", text },
      {
        role: "assistant",
        text: `${t("assistantIntro")}\n• ${t("plan1")}\n• ${t("plan2")}\n• ${t("plan3")}`,
      },
    ]);
    setInput("");
  }

  function create() {
    startTransition(() => {
      void createProjectFromPrompt(idea);
    });
  }

  const started = messages.length > 0;

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Conversation */}
      {started && (
        <div
          ref={scrollRef}
          className="mb-4 max-h-[46vh] space-y-4 overflow-y-auto rounded-3xl border border-border p-5"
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
                    {t("assistant")}
                  </div>
                )}
                {m.text}
              </div>
            </div>
          ))}

          {/* Create CTA after the plan */}
          <div className="flex flex-col items-start gap-2 pt-1">
            <Button onClick={create} disabled={isPending} className="gap-2">
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t("creating")}
                </>
              ) : (
                <>
                  <Rocket className="size-4" />
                  {t("createCta")}
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">{t("modelNote")}</p>
          </div>
        </div>
      )}

      {/* Composer */}
      <div className="glass rounded-3xl border border-border p-2 shadow-xl">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={t("placeholder")}
            className="max-h-40 min-h-[48px] w-full resize-none bg-transparent px-3 py-2 text-sm outline-none"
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
      <p className="mt-3 text-center text-xs text-muted-foreground">
        {t("signinNote")}
      </p>
    </div>
  );
}
