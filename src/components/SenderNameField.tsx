"use client";

import { MAX_SENDER_NAME_LENGTH } from "@/lib/message-rules";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function SenderNameField({ value, onChange, disabled = false }: Props) {
  return (
    <div className="sender-field">
      <div className="field-label-row">
        <label className="field-label" htmlFor="sender-name">
          Sign your note <span className="optional-tag">(optional)</span>
        </label>
      </div>
      <input
        id="sender-name"
        name="sender-name"
        className="text-input"
        type="text"
        value={value}
        maxLength={MAX_SENDER_NAME_LENGTH}
        disabled={disabled}
        autoComplete="off"
        placeholder="e.g. Alex, or With love, Mum"
        aria-describedby="sender-name-hint"
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p className="field-hint" id="sender-name-hint">
        Shown to anyone with the Share Link. Blank = anonymous.
      </p>
    </div>
  );
}
