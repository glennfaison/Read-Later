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
      <fieldset disabled={disabled}>
        <legend className="field-label">
          Card style <span className="optional-tag">(optional)</span>
        </legend>
        <div className="theme-options">
          {CARD_THEMES.map((theme) => (
            <label className="theme-option" key={theme.id}>
              <input
                type="radio"
                name="card-theme"
                value={theme.id}
                checked={value === theme.id}
                onChange={() => onChange(theme.id)}
              />
              <span aria-hidden="true">{theme.ornament}</span>
              {theme.label}
            </label>
          ))}
        </div>
      </fieldset>
      <details onToggle={(event) => setPreviewOpen(event.currentTarget.open)}>
        <summary>Preview your card</summary>
        {previewOpen && (
          // Following a link here would navigate away and lose the draft.
          <div className="theme-preview" onClick={(event) => event.preventDefault()}>
            <MessageCard theme={value} html={sanitizeMessageHtml(html)} sender={sender.trim()} />
          </div>
        )}
      </details>
      <p className="field-hint">
        Recipients see the style only after the note opens. Images are not shown in this preview.
      </p>
    </div>
  );
}
