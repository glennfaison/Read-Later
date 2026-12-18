"use client";

import { useState } from "react";
import Link from "next/link";

type Props = {
  shareUrl: string;
  managementUrl: string;
  unlockAt: Date;
};

function localDateTime(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}

export function ShareLinks({ shareUrl, managementUrl, unlockAt }: Props) {
  const [copied, setCopied] = useState<"share" | "manage" | null>(null);
  const [error, setError] = useState("");

  async function copy(value: string, kind: "share" | "manage") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setError("");
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Could not copy the link. Select and copy it manually.");
    }
  }

  const whatsappText = `I've written you a timed message. Open it here: ${shareUrl}`;

  return (
    <section className="success-panel" aria-live="polite">
      <div className="success-icon" aria-hidden="true">✓</div>
      <p className="eyebrow">Your message is ready</p>
      <h2>It will open on its own time.</h2>
      <p className="unlock-confirmation">
        Unlocks {localDateTime(unlockAt)}
      </p>
      <p className="receiver-time-note">
        That is your local time. Recipients will see the same instant in their own timezone.
      </p>
      <div className="link-card">
        <div>
          <strong>Share with your recipient</strong>
          <p>Anyone with this link can read the message after it unlocks.</p>
        </div>
        <div className="link-row">
          <input aria-label="Public share link" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" className="button button-secondary" onClick={() => void copy(shareUrl, "share")}>
            {copied === "share" ? "Copied" : "Copy"}
          </button>
        </div>
        <a
          className="button button-whatsapp"
          href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span aria-hidden="true">↗</span> Share with WhatsApp
        </a>
      </div>
      <div className="management-card">
        <div className="management-heading">
          <span aria-hidden="true">🔐</span>
          <div>
            <strong>Your private management link</strong>
            <p>Edit before unlock or delete your message. Save this link somewhere safe.</p>
          </div>
        </div>
        <div className="link-row">
          <input aria-label="Secret management link" readOnly value={managementUrl} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" className="button button-secondary" onClick={() => void copy(managementUrl, "manage")}>
            {copied === "manage" ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="warning-note">If you lose this link, it cannot be recovered. It is separate from the share link.</p>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <Link className="start-over-link" href="/">Create another timed message</Link>
    </section>
  );
}
