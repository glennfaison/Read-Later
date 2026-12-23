"use client";

import { useState } from "react";
import { sanitizeMessageHtml } from "@/lib/content";
import { CARD_THEMES, type CardTheme } from "@/lib/themes";
import { MessageCard } from "./MessageCard";

type Props = {
  value: CardTheme;
  onChange: (value: CardTheme) => void;
  html: string;
  sender: string;
  disabled?: boolean;
};

export function ThemePicker({ value, onChange, html, sender, disabled = false }: Props) {
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div className="theme-picker">
      <div className="field-label-row">
        <span className="field-label" id="card-style-label">
          Card style <span className="optional-tag">(optional)</span>
        </span>
        <button
          type="button"
          className="preview-toggle"
          aria-expanded={previewOpen}
          onClick={() => setPreviewOpen((open) => !open)}
        >
          {previewOpen ? "Hide preview" : "Preview"}
        </button>
      </div>
      <div className="preset-row theme-options" role="group" aria-labelledby="card-style-label">
        {CARD_THEMES.map((theme) => (
          <button
            type="button"
            className={value === theme.id ? "preset-chip preset-chip-active" : "preset-chip"}
            key={theme.id}
            aria-pressed={value === theme.id}
            disabled={disabled}
            onClick={() => onChange(theme.id)}
          >
            <span aria-hidden="true">{theme.ornament}</span> {theme.label}
          </button>
        ))}
      </div>
      {previewOpen && (
        // Following a link here would navigate away and lose the draft.
        <div className="theme-preview" onClick={(event) => event.preventDefault()}>
          <MessageCard theme={value} html={sanitizeMessageHtml(html)} sender={sender.trim()} />
        </div>
      )}
    </div>
  );
}
