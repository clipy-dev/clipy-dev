"use client";

import * as React from "react";
import { UploadCloud, Loader2, CheckCircle2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn, formatBytes } from "@/lib/utils";

interface DeployUploadFormProps {
  projectId: string;
}

type UploadState =
  | { phase: "idle" }
  | { phase: "uploading" }
  | { phase: "success"; url: string; files: number }
  | { phase: "error"; message: string };

/**
 * Drag-and-drop ZIP uploader. Posts a multipart form to /api/deploy/upload and
 * reflects the deployment result. Pairs with the upload route handler.
 */
export function DeployUploadForm({ projectId }: DeployUploadFormProps) {
  const [state, setState] = React.useState<UploadState>({ phase: "idle" });
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  function pickFile(f: File | null) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".zip")) {
      setState({ phase: "error", message: "Please choose a .zip file." });
      return;
    }
    setFile(f);
    setState({ phase: "idle" });
  }

  async function handleUpload() {
    if (!file) return;
    setState({ phase: "uploading" });
    try {
      const body = new FormData();
      body.append("projectId", projectId);
      body.append("file", file);

      const res = await fetch("/api/deploy/upload", {
        method: "POST",
        body,
      });
      const data = (await res.json()) as {
        url?: string;
        files?: number;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error ?? `Upload failed (${res.status}).`);
      }
      setState({
        phase: "success",
        url: data.url ?? "",
        files: data.files ?? 0,
      });
    } catch (error) {
      setState({ phase: "error", message: (error as Error).message });
    }
  }

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickFile(e.dataTransfer.files?.[0] ?? null);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-10 text-center transition-colors",
          dragging && "border-primary bg-accent",
        )}
      >
        <UploadCloud className="mb-3 size-8 text-muted-foreground" />
        <p className="text-sm font-medium">
          Drag &amp; drop your site ZIP here
        </p>
        <p className="text-xs text-muted-foreground">or click to browse</p>
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {file && (
        <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
          <span className="truncate">{file.name}</span>
          <span className="ml-3 shrink-0 text-muted-foreground">
            {formatBytes(file.size)}
          </span>
        </div>
      )}

      <Button
        onClick={handleUpload}
        disabled={!file || state.phase === "uploading"}
        className="w-full gap-2"
      >
        {state.phase === "uploading" ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Deploying…
          </>
        ) : (
          "Deploy"
        )}
      </Button>

      {state.phase === "success" && (
        <div className="flex items-start gap-2 rounded-md border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-500">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <div>
            <p>Deployed {state.files} files.</p>
            {state.url && (
              <a
                href={state.url}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {state.url}
              </a>
            )}
          </div>
        </div>
      )}

      {state.phase === "error" && (
        <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          <XCircle className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}
    </div>
  );
}
