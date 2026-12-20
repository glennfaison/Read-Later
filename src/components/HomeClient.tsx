"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MessageComposer, type DraftAttachment } from "./MessageComposer";
import { CreationNotice, type CreatedMessage } from "./CreationNotice";
import { SavedMessages } from "./SavedMessages";
import { SenderNameField } from "./SenderNameField";
import {
  createEncryptionKey,
  copyToArrayBuffer,
  createMessagePayload,
  encodeBase64Url,
  encryptFile,
  encryptText,
  hashCapabilityToken,
} from "@/lib/crypto";
import { MAX_ATTACHMENT_BYTES, normalizeSenderName } from "@/lib/message-rules";
import { buildManagementUrl, buildShareUrl } from "@/lib/saved-messages";
import { useSavedMessages } from "@/lib/use-saved-messages";

function nextFestiveDate(month: number, day: number): string {
  const now = new Date();
  let year = now.getFullYear();
  let date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (date.getTime() <= now.getTime()) {
    year += 1;
    date = new Date(year, month - 1, day, 12, 0, 0, 0);
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T12:00`;
}

function jsonResponseError(body: unknown): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return "The message could not be saved. Please try again.";
}

export function HomeClient() {
  const [html, setHtml] = useState("<p></p>");
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [unlockAt, setUnlockAt] = useState("");
  const [sender, setSender] = useState("");
  const [sendNow, setSendNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notices, setNotices] = useState<CreatedMessage[]>([]);
  // Bumping the key remounts the composer, giving the Sender a blank form.
  const [composerKey, setComposerKey] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { entries: savedEntries, save: saveEntry, remove: removeEntry } = useSavedMessages();

  async function createMessage() {
    setSubmitting(true);
    setError("");
    try {
      if (!sendNow && (!unlockAt || new Date(unlockAt).getTime() <= Date.now())) {
        throw new Error("Choose a future unlock time or explicitly select Send now.");
      }
      // Validate the sign-off before anything is created on the server.
      normalizeSenderName(sender);
      const key = createEncryptionKey();
      const managementToken = encodeBase64Url(crypto.getRandomValues(new Uint8Array(32)));
      const managementTokenHash = await hashCapabilityToken(managementToken);
      const attachmentDescriptors = attachments.map((attachment) => {
        if (!attachment.file) throw new Error("An attachment is no longer available.");
        if (attachment.file.size > MAX_ATTACHMENT_BYTES) {
          throw new Error("Each image must be smaller than 10 MB.");
        }
        return { id: attachment.id, encryptedSize: attachment.file.size + 28 };
      });

      const createResponse = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unlockAt: sendNow ? null : new Date(unlockAt).toISOString(),
          sendNow,
          managementTokenHash,
          attachments: attachmentDescriptors,
        }),
      });
      const createResult = await createResponse.json();
      if (!createResponse.ok) throw new Error(jsonResponseError(createResult));

      const uploads = createResult.uploads as Array<{
        id: string;
        objectKey: string;
        uploadUrl: string;
      }>;
      await Promise.all(
        uploads.map(async (upload) => {
          const draft = attachments.find((item) => item.id === upload.id);
          if (!draft?.file) throw new Error("An attachment is no longer available.");
          const encryptedBytes = await encryptFile(key, draft.file);
          const uploadResponse = await fetch(upload.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            body: new Blob([copyToArrayBuffer(encryptedBytes)], { type: "application/octet-stream" }),
          });
          if (!uploadResponse.ok) {
            throw new Error("An encrypted image could not be uploaded. Please try again.");
          }
        }),
      );

      const payload = createMessagePayload({ html, attachments, sender });
      const encryptedPayload = await encryptText(key, JSON.stringify(payload));
      const completeResponse = await fetch(`/api/messages/${createResult.id}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${managementToken}`,
        },
        body: JSON.stringify(encryptedPayload),
      });
      const completeResult = await completeResponse.json();
      if (!completeResponse.ok) throw new Error(jsonResponseError(completeResult));

      const links = { id: createResult.id as string, key, token: managementToken };
      const notice: CreatedMessage = {
        ...links,
        shareUrl: buildShareUrl(window.location.origin, links),
        managementUrl: buildManagementUrl(window.location.origin, links),
        unlockAt: new Date(createResult.unlockAt),
      };
      // Keep the Sender in the writing flow: show a dismissible notice and
      // hand back a blank composer instead of replacing the form.
      setNotices((current) => [notice, ...current]);
      setHtml("<p></p>");
      setAttachments([]);
      setUnlockAt("");
      setSender("");
      setSendNow(false);
      setComposerKey((value) => value + 1);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The message could not be saved. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Letter for Later home">
          <span className="brand-mark" aria-hidden="true">◷</span>
          <span>Letter for Later</span>
        </Link>
        <span className="header-note">A little note from the future</span>
      </header>

      <section className="hero">
        <div className="hero-sparkle sparkle-one" aria-hidden="true">✦</div>
        <div className="hero-sparkle sparkle-two" aria-hidden="true">✧</div>
        <p className="eyebrow">Make a moment worth waiting for</p>
        <h1>Some words are<br /><span>better with a little time.</span></h1>
        <p className="hero-copy">
          Write a note for someone you care about. Pick the moment it opens.
          We&apos;ll keep it safe until then.
        </p>
        <div className="hero-decoration" aria-hidden="true">
          <span>✿</span><span>✧</span><span>♡</span><span>✦</span><span>❋</span>
        </div>
      </section>

      {notices.length > 0 && (
        <div className="notice-stack">
          {notices.map((notice) => (
            <CreationNotice
              key={notice.id}
              message={notice}
              saved={savedEntries.some((entry) => entry.id === notice.id)}
              onSave={() =>
                saveEntry({
                  id: notice.id,
                  key: notice.key,
                  token: notice.token,
                  unlockAt: notice.unlockAt,
                })
              }
              onDismiss={() => {
                setNotices((current) => current.filter((item) => item.id !== notice.id));
                titleRef.current?.focus();
              }}
            />
          ))}
        </div>
      )}

      <section className="compose-card" aria-labelledby="compose-title">
        <div className="card-heading">
          <span className="step-badge">01</span>
          <div>
            <p className="eyebrow">Your note</p>
            <h2 id="compose-title" ref={titleRef} tabIndex={-1}>Write from the heart</h2>
          </div>
        </div>
        <MessageComposer
          key={composerKey}
          html={html}
          onHtmlChange={setHtml}
          attachments={attachments}
          onAttachmentsChange={setAttachments}
          onSubmit={() => void createMessage()}
          submitLabel="Create my timed message"
          submitting={submitting}
        >
          <section className="unlock-picker">
            <div className="field-label-row">
              <label className="field-label" htmlFor="unlock-at">When should it open?</label>
              <span className="timezone-hint">Your local time</span>
            </div>
            <input
              id="unlock-at"
              className="date-input"
              type="datetime-local"
              value={unlockAt}
              disabled={sendNow || submitting}
              onChange={(event) => {
                setUnlockAt(event.currentTarget.value);
                setSendNow(false);
              }}
              required={!sendNow}
              aria-describedby="timezone-description"
            />
            <p className="field-hint" id="timezone-description">
              Recipients will see this moment in their own local timezone.
            </p>
            <div className="preset-row" aria-label="Festive date presets">
              <button
                type="button"
                className="preset-chip"
                onClick={() => {
                  setUnlockAt(nextFestiveDate(12, 25));
                  setSendNow(false);
                }}
              >
                🎄 Christmas
              </button>
              <button
                type="button"
                className="preset-chip"
                onClick={() => {
                  setUnlockAt(nextFestiveDate(1, 1));
                  setSendNow(false);
                }}
              >
                ✨ New Year
              </button>
              <button
                type="button"
                className={sendNow ? "preset-chip preset-chip-active" : "preset-chip"}
                onClick={() => {
                  setSendNow(true);
                  setUnlockAt("");
                }}
              >
                Send now
              </button>
            </div>
          </section>
          <SenderNameField
            value={sender}
            onChange={setSender}
            disabled={submitting}
          />
        </MessageComposer>
        {error && <p className="form-error submission-error" role="alert">{error}</p>}
        <p className="privacy-footnote">
          🔒 Your message is encrypted in your browser. No account needed.
        </p>
      </section>

      <SavedMessages entries={savedEntries} onRemove={removeEntry} />

      <section className="how-it-works" aria-label="How it works">
        <div className="how-item">
          <span className="how-icon" aria-hidden="true">✍</span>
          <strong>Write your note</strong>
          <span>Words, photos, and all the feels.</span>
        </div>
        <span className="how-connector" aria-hidden="true">→</span>
        <div className="how-item">
          <span className="how-icon" aria-hidden="true">◷</span>
          <strong>Choose the moment</strong>
          <span>A birthday, a holiday, or just because.</span>
        </div>
        <span className="how-connector" aria-hidden="true">→</span>
        <div className="how-item">
          <span className="how-icon" aria-hidden="true">♡</span>
          <strong>Share a little magic</strong>
          <span>They get a countdown until it&apos;s time.</span>
        </div>
      </section>

      <footer className="site-footer">
        <span>Made for the moments that matter.</span>
        <span>🔐 End-to-end encrypted · No account needed</span>
      </footer>
    </main>
  );
}
