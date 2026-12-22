"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { CopyButton } from "./CopyButton";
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
  /** True when the link pair was stored on this device automatically. */
  saved: boolean;
  onDismiss: () => void;
};

export function CreationNotice({ message, saved, onDismiss }: Props) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const [managementCopied, setManagementCopied] = useState(false);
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
        <CopyButton
          value={message.shareUrl}
          label="Copy Share Link"
          className="button button-secondary"
        />
        <a
          className="button button-whatsapp"
          href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span aria-hidden="true">↗</span> Share with WhatsApp
        </a>
      </div>

      {saved ? (
        <div className="notice-manage notice-manage-saved">
          <p>
            <span aria-hidden="true">🔐</span> Both links are saved under{" "}
            <strong>Links</strong> (top right) on this device. Keep the
            management link private.
          </p>
          <div className="notice-manage-actions">
            <CopyButton
              value={message.managementUrl}
              label="Copy management link"
              onCopied={() => setManagementCopied(true)}
            />
            <Link className="button button-quiet" href={`/links/${message.id}`}>
              View details
            </Link>
          </div>
        </div>
      ) : (
        <div className="management-card notice-manage" role="alert">
          <div className="management-heading">
            <span aria-hidden="true">🔐</span>
            <div>
              <strong>Keep your management link safe</strong>
              <p>
                This browser wouldn’t let us save your links. Copy the
                management link now: without it you can’t edit or delete this
                message, and it can’t be recovered.
              </p>
            </div>
          </div>
          <div className="notice-manage-actions">
            <CopyButton
              value={message.managementUrl}
              label="Copy management link"
              className="button button-secondary"
              onCopied={() => setManagementCopied(true)}
            />
          </div>
          <details className="notice-details">
            <summary>Show links</summary>
            <div className="link-row">
              <input aria-label="Public share link" readOnly value={message.shareUrl}
                onFocus={(event) => event.currentTarget.select()} />
            </div>
            <div className="link-row">
              <input aria-label="Secret management link" readOnly value={message.managementUrl}
                onFocus={(event) => event.currentTarget.select()} />
            </div>
          </details>
        </div>
      )}

      {confirming && !secured && (
        <div className="notice-confirm" role="alert">
          <p>
            You haven’t copied the management link and it couldn’t be saved. Without it you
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
