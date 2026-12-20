"use client";

import { useState } from "react";
import { formatUnlockTime } from "@/lib/format-time";
import {
  buildManagementUrl,
  buildShareUrl,
  savedMessageStatus,
  type SavedMessage,
} from "@/lib/saved-messages";

type Props = {
  entries: SavedMessage[];
  onRemove: (id: string) => void;
};

const STATUS_LABEL = { waiting: "Waiting", open: "Opened", expired: "Expired" } as const;

export function SavedMessages({ entries, onRemove }: Props) {
  const [now] = useState(() => new Date());
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState("");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (entries.length === 0) return null;
  const origin = window.location.origin;

  async function copy(value: string, marker: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(marker);
      setCopyError("");
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopyError("Could not copy the link. Use “Open” or “Manage” instead.");
    }
  }

  return (
    <section className="saved-messages" aria-labelledby="saved-messages-title">
      <details>
        <summary id="saved-messages-title">
          Saved on this device <span className="saved-count">({entries.length})</span>
        </summary>
        <p className="saved-intro">
          These links are stored only in this browser on this device. They are
          capabilities: anyone who can use this browser profile can open them.
          If you clear your browser data they are gone and cannot be recovered.
          Removing one here does <strong>not</strong> delete the message; do that
          from its management link.
        </p>
        <ul className="saved-list">
          {entries.map((entry) => {
            const status = savedMessageStatus(entry, now);
            const when = formatUnlockTime(entry.unlockAt);
            const shareUrl = buildShareUrl(origin, entry);
            const managementUrl = buildManagementUrl(origin, entry);
            return (
              <li className="saved-item" key={entry.id}>
                <div className="saved-item-heading">
                  <span className={`status-chip status-${status}`}>{STATUS_LABEL[status]}</span>
                  <strong>
                    {status === "waiting" ? `Opens ${when}` : `Opened ${when}`}
                  </strong>
                </div>
                {status === "expired" ? (
                  <p className="field-hint">
                    This message has expired and is no longer available.
                  </p>
                ) : (
                  <div className="saved-item-actions">
                    <a
                      className="button button-quiet"
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open share link for the message that ${status === "waiting" ? "opens" : "opened"} ${when}`}
                    >
                      Open
                    </a>
                    <a
                      className="button button-quiet"
                      href={managementUrl}
                      aria-label={`Manage the message that ${status === "waiting" ? "opens" : "opened"} ${when}`}
                    >
                      Manage
                    </a>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => void copy(shareUrl, `${entry.id}:share`)}
                      aria-label={`Copy share link for the message that ${status === "waiting" ? "opens" : "opened"} ${when}`}
                    >
                      {copied === `${entry.id}:share` ? "Copied" : "Copy share link"}
                    </button>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => void copy(managementUrl, `${entry.id}:manage`)}
                      aria-label={`Copy management link for the message that ${status === "waiting" ? "opens" : "opened"} ${when}`}
                    >
                      {copied === `${entry.id}:manage` ? "Copied" : "Copy management link"}
                    </button>
                  </div>
                )}
                {confirmingId === entry.id ? (
                  <div className="notice-confirm" role="alert">
                    <p>
                      Forget this message on this device? It will not be deleted,
                      but this browser will no longer remember its links.
                    </p>
                    <div className="notice-confirm-actions">
                      <button type="button" className="button button-secondary" onClick={() => setConfirmingId(null)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="button button-danger"
                        onClick={() => {
                          onRemove(entry.id);
                          setConfirmingId(null);
                        }}
                      >
                        Remove from this device
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="saved-remove"
                    onClick={() => setConfirmingId(entry.id)}
                    aria-label={`Remove the message that ${status === "waiting" ? "opens" : "opened"} ${when} from this device`}
                  >
                    Remove from this device
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {copyError && <p className="form-error" role="alert">{copyError}</p>}
      </details>
    </section>
  );
}
