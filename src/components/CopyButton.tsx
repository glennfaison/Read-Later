"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  value: string;
  label: string;
  className?: string;
  /** Called after the text was copied successfully. */
  onCopied?: () => void;
};

export function CopyButton({ value, label, className = "button button-quiet", onCopied }: Props) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      onCopied?.();
    } catch {
      setStatus("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), 2200);
  }

  return (
    <button type="button" className={className} onClick={() => void copy()}>
      <span className="copy-label" aria-live="polite">
        {status === "copied" ? "Copied" : status === "failed" ? "Couldn’t copy" : label}
      </span>
    </button>
  );
}
