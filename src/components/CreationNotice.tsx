"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatUnlockTime } from "@/lib/format-time";

export type CreatedMessage = {
  id: string;
  key: string;
  token: string;
  shareUrl: string;
  managementUrl: string;
  unlockAt: Date;
};

type Props = {
  message: CreatedMessage;
  saved: boolean;
  /** Returns false when the browser could not store the entry. */
  onSave: () => boolean;
  onDismiss: () => void;
};

export function CreationNotice({ message, saved, onSave, onDismiss }: Props) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<"share" | "manage" | null>(null);
  const [managementCopied, setManagementCopied] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [confirming, setConfirming] = useState(false);

  // Bring the confirmation into view and announce it to keyboard and
  // screen-reader users without leaving the composing experience.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "nearest" });
  }, []);

  const secured = saved || managementCopied;

  async function copy(value: string, kind: "share" | "manage") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setCopyError("");
      if (kind === "manage") setManagementCopied(true);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopyError("Could not copy the link. Open “Show links” and copy it manually.");
    }
  }

  function save() {
    setSaveFailed(!onSave());
  }

  function requestDismiss() {
    if (secured) onDismiss();
    else setConfirming(true);
  }

  function keepOpen() {
    setConfirming(false);
    // The focused button is about to unmount; keep keyboard focus in the notice.
    ref.current?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") requestDismiss();
  }

  const whatsappText = `I've written you a timed message. Open it here: ${message.shareUrl}`;

  return (
    <section
      ref={ref}
      className="creation-notice"
      tabIndex={-1}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
    >
      <div className="notice-header">
        <span className="notice-icon" aria-hidden="true">✓</span>
        <div className="notice-title">
          <strong id={titleId}>Timed message created</strong>
          <span>Unlocks {formatUnlockTime(message.unlockAt)}</span>
        </div>
        <button
          type="button"
          className="notice-dismiss"
          aria-label="Dismiss this notification"
          onClick={requestDismiss}
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>

      <div className="notice-actions">
        <button
          type="button"
          className="button button-secondary"
          onClick={() => void copy(message.shareUrl, "share")}
        >
          {copied === "share" ? "Copied" : "Copy Share Link"}
        </button>
        <a
          className="button button-whatsapp"
          href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span aria-hidden="true">↗</span> Share with WhatsApp
        </a>
      </div>

      <div className="management-card notice-manage">
        <div className="management-heading">
          <span aria-hidden="true">🔐</span>
          <div>
            <strong>Your secret management link</strong>
            <p>
              Lets you edit before unlock or delete this message. It is separate
              from the Share Link, so keep it private.
            </p>
          </div>
        </div>
        <div className="notice-manage-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={save}
            disabled={saved}
          >
            {saved ? "Saved in this browser ✓" : "Save in this browser"}
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => void copy(message.managementUrl, "manage")}
          >
            {copied === "manage" ? "Copied" : "Copy management link"}
          </button>
        </div>
        {saved ? (
          <p className="field-hint" role="status">
            Find it under “Saved on this device” below the form.
          </p>
        ) : (
          <p className="field-hint">
            Saved on this device only, not to an account or the cloud. Anyone who
            can use this browser profile can open saved links, and clearing
            browser data erases them for good.
          </p>
        )}
        {saveFailed && (
          <p className="form-error" role="alert">
            This browser would not let us save it. Copy the management link and
            keep it somewhere safe instead.
          </p>
        )}
      </div>

      <details className="notice-details">
        <summary>Show links</summary>
        <div className="link-row">
          <input
            aria-label="Public share link"
            readOnly
            value={message.shareUrl}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
        <div className="link-row">
          <input
            aria-label="Secret management link"
            readOnly
            value={message.managementUrl}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      </details>

      {copyError && <p className="form-error" role="alert">{copyError}</p>}

      {confirming && !secured && (
        <div className="notice-confirm" role="alert">
          <p>
            You haven’t saved or copied the management link. Without it you
            can’t edit or delete this message, and it can’t be recovered.
          </p>
          <div className="notice-confirm-actions">
            <button type="button" className="button button-secondary" onClick={keepOpen}>
              Keep open
            </button>
            <button type="button" className="button button-danger" onClick={onDismiss}>
              Dismiss anyway
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
