"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type CopyState = "idle" | "copied" | "failed";

const COPY_LABELS: Record<CopyState, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Select it and copy",
};

export function CopyableText({ label, text }: { label: string; text: string }) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  // Browsers offer the clipboard only on HTTPS and localhost, not on a plain HTTP LAN address.
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Button type="button" variant="outline" size="sm" onClick={copyText}>
          {COPY_LABELS[copyState]}
        </Button>
      </div>
      <code className="rounded-md bg-muted p-3 text-sm break-all select-all">{text}</code>
    </div>
  );
}
