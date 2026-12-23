"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MessageComposer, type DraftAttachment } from "./MessageComposer";
import { CreationNotice, type CreatedMessage } from "./CreationNotice";
import { ScheduleField } from "./ScheduleField";
import { SiteHeader } from "./SiteHeader";
import { SenderNameField } from "./SenderNameField";
import { ThemePicker } from "./ThemePicker";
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
import { DEFAULT_CARD_THEME, type CardTheme } from "@/lib/themes";
import { isFutureUnlock, parseLocalValue } from "@/lib/schedule";
import { useSavedMessages } from "@/lib/use-saved-messages";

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
  const [theme, setTheme] = useState<CardTheme>(DEFAULT_CARD_THEME);
  const [sendNow, setSendNow] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleInvalid, setScheduleInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notices, setNotices] = useState<CreatedMessage[]>([]);
  // Bumping the key remounts the composer, giving the Sender a blank form.
  const [composerKey, setComposerKey] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { entries: savedEntries, save: saveEntry } = useSavedMessages();

  async function createMessage() {
    setSubmitting(true);
    setError("");
    try {
      if (!sendNow && !isFutureUnlock(unlockAt)) {
        setScheduleInvalid(true);
        setScheduleOpen(true);
        throw new Error("Choose a future time for it to open, or select Send now.");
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
          unlockAt: sendNow ? null : parseLocalValue(unlockAt)?.toISOString(),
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

      const payload = createMessagePayload({ html, attachments, sender, theme });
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
      // Remember the link pair on this device right away; the Sender can find
      // it again under Links without having to opt in.
      saveEntry({ ...links, unlockAt: notice.unlockAt });
      // Keep the Sender in the writing flow: show a dismissible notice and
      // hand back a blank composer instead of replacing the form.
      setNotices((current) => [notice, ...current]);
      setHtml("<p></p>");
      setAttachments([]);
      setUnlockAt("");
      setSender("");
      setTheme(DEFAULT_CARD_THEME);
      setSendNow(false);
      setScheduleOpen(false);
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
      <SiteHeader />

      <section className="hero">
        <div className="hero-sparkle sparkle-one" aria-hidden="true">✦</div>
        <div className="hero-sparkle sparkle-two" aria-hidden="true">✧</div>
        <p className="eyebrow">Encrypted timed messages for moments that matter</p>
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
          actions={
            <ScheduleField
              unlockAt={unlockAt}
              sendNow={sendNow}
              open={scheduleOpen}
              onOpenChange={setScheduleOpen}
              invalid={scheduleInvalid}
              disabled={submitting}
              onChange={(value) => {
                setUnlockAt(value.unlockAt);
                setSendNow(value.sendNow);
                setScheduleInvalid(false);
                setError("");
              }}
            />
          }
        >
          <SenderNameField
            value={sender}
            onChange={setSender}
            disabled={submitting}
          />
          <ThemePicker
            value={theme}
            onChange={setTheme}
            html={html}
            sender={sender}
            disabled={submitting}
          />
        </MessageComposer>
        {error && <p className="form-error submission-error" role="alert">{error}</p>}
        <p className="privacy-footnote">
          🔒 Encrypted in your browser. No account needed.
        </p>
      </section>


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

      <section className="fit-guide" aria-labelledby="fit-guide-title">
        <p className="eyebrow">Choosing a message tool</p>
        <h2 id="fit-guide-title">Is Letter for Later the right fit?</h2>
        <p>
          It&apos;s for people who want to write a personal note now and share a
          link that reveals it on a chosen date, without accounts. It uses a
          link and unlock time rather than scheduling email or chat delivery;
          it won&apos;t send the message or confirm it was read.
        </p>
        <Link href="/about#who-its-for">Who it&apos;s for and how it compares</Link>
      </section>

      <footer className="site-footer">
        <span>Made for the moments that matter.</span>
        <span>
          <Link href="/about">About</Link> · <Link href="/contact">Contact</Link> ·{" "}
          <Link href="/privacy">Privacy</Link>
        </span>
        <span>🔐 End-to-end encrypted · No account needed</span>
      </footer>
    </main>
  );
}
