"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CopyButton } from "./CopyButton";
import { SiteHeader } from "./SiteHeader";
import { formatShortTime, formatUnlockTime } from "@/lib/format-time";
import {
  buildManagementUrl,
  buildShareUrl,
  savedMessageStatus,
} from "@/lib/saved-messages";
import { useSavedMessages } from "@/lib/use-saved-messages";

const STATUS_LABEL = { waiting: "Waiting", open: "Opened", expired: "Expired" } as const;
const noopSubscribe = () => () => {};

export function SavedLinkDetail({ id }: { id: string }) {
  const router = useRouter();
  const { entries, remove } = useSavedMessages();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [now] = useState(() => new Date());
  const [confirming, setConfirming] = useState(false);
  const entry = entries.find((item) => item.id === id);

  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="compose-card link-detail" aria-labelledby="link-detail-title">
        {!hydrated ? (
          <p className="field-hint">Loading…</p>
        ) : !entry ? (
          <div className="unavailable-state">
            <h1 id="link-detail-title">We can’t find these links here.</h1>
            <p className="field-hint">
              Links are saved only in the browser that created the message, and
              clearing browser data erases them.
            </p>
            <Link className="button button-primary" href="/">Write a new message</Link>
          </div>
        ) : (
          (() => {
            const origin = window.location.origin;
            const shareUrl = buildShareUrl(origin, entry);
            const managementUrl = buildManagementUrl(origin, entry);
            const status = savedMessageStatus(entry, now);
            const whatsappText = `I've written you a timed message. Open it here: ${shareUrl}`;
            return (
              <>
                <div className="link-detail-heading">
                  <div>
                    <p className="eyebrow">Message details</p>
                    <h1 id="link-detail-title">
                      {status === "waiting" ? "Opens" : "Opened"} {formatUnlockTime(entry.unlockAt)}
                    </h1>
                  </div>
                  <span className={`status-chip status-${status}`}>{STATUS_LABEL[status]}</span>
                </div>
                <p className="field-hint">Saved here {formatShortTime(entry.savedAt)}</p>

                {status === "expired" ? (
                  <p className="field-hint">
                    This message has expired and is no longer available, so its
                    links no longer work.
                  </p>
                ) : (
                  <>
                    <div className="link-block">
                      <label htmlFor="detail-share">Share Link</label>
                      <p>Send this to the person who should open the message.</p>
                      <div className="link-row">
                        <input id="detail-share" readOnly value={shareUrl}
                          onFocus={(event) => event.currentTarget.select()} />
                      </div>
                      <div className="link-actions">
                        <CopyButton value={shareUrl} label="Copy" className="button button-secondary" />
                        <a className="button button-quiet" href={shareUrl} target="_blank" rel="noopener noreferrer">Open</a>
                        <a
                          className="button button-whatsapp"
                          href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </div>

                    <div className="link-block link-block-secret">
                      <label htmlFor="detail-manage"><span aria-hidden="true">🔐</span> Management Link</label>
                      <p>Secret. Lets you edit before unlock or delete the message.</p>
                      <div className="link-row">
                        <input id="detail-manage" readOnly value={managementUrl}
                          onFocus={(event) => event.currentTarget.select()} />
                      </div>
                      <div className="link-actions">
                        <CopyButton value={managementUrl} label="Copy" className="button button-secondary" />
                        <a className="button button-quiet" href={managementUrl}>Manage</a>
                      </div>
                    </div>
                  </>
                )}

                {confirming ? (
                  <div className="notice-confirm" role="alert">
                    <p>
                      Forget these links on this device? The message will not be
                      deleted, but this browser will no longer remember them.
                    </p>
                    <div className="notice-confirm-actions">
                      <button type="button" className="button button-secondary" onClick={() => setConfirming(false)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="button button-danger"
                        onClick={() => {
                          remove(entry.id);
                          router.push("/");
                        }}
                      >
                        Remove from this device
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="saved-remove" onClick={() => setConfirming(true)}>
                    Remove from this device
                  </button>
                )}
              </>
            );
          })()
        )}
      </section>
    </main>
  );
}
