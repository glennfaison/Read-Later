"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageComposer, type DraftAttachment } from "./MessageComposer";
import { LinksMenu } from "./LinksMenu";
import { SenderNameField } from "./SenderNameField";
import { ThemePicker } from "./ThemePicker";
import {
  decryptFile,
  decryptText,
  copyToArrayBuffer,
  createMessagePayload,
  encryptFile,
  encryptText,
  validateMessagePayload,
} from "@/lib/crypto";
import { isSupportedImageType, sanitizeMessageHtml } from "@/lib/content";
import { MAX_ATTACHMENT_BYTES, normalizeSenderName } from "@/lib/message-rules";
import { DEFAULT_CARD_THEME, type CardTheme } from "@/lib/themes";
import { useUrlFragment } from "@/lib/use-url-fragment";

type Status = "loading" | "ready" | "error" | "deleted";

function responseError(body: unknown): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return "The request could not be completed. Please try again.";
}

function formatLocalTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function ManagementClient({ id }: { id: string }) {
  const fragment = useUrlFragment();
  const fragmentParams =
    fragment === null ? null : new URLSearchParams(fragment.slice(1));
  const token = fragmentParams?.get("token") ?? "";
  const key = fragmentParams?.get("key") ?? "";
  const validLink =
    /^[A-Za-z0-9_-]{43}$/.test(token) && /^[A-Za-z0-9_-]{43}$/.test(key);
  const [status, setStatus] = useState<Status>("loading");
  const [unlockAt, setUnlockAt] = useState("");
  const [html, setHtml] = useState("");
  const [sender, setSender] = useState("");
  const [theme, setTheme] = useState<CardTheme>(DEFAULT_CARD_THEME);
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);
  const attachmentsRef = useRef(attachments);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  useEffect(() => {
    if (fragment === null || !validLink) return;
    let active = true;
    fetch(`/api/messages/${id}/manage`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(responseError(body));
        const decrypted = await decryptText(key, {
          ciphertext: body.ciphertext as string,
          iv: body.iv as string,
        });
        const payload = validateMessagePayload(JSON.parse(decrypted));
        const fileRows = body.attachments as Array<{
          id: string;
          objectKey: string;
          encryptedSize: number;
          downloadUrl: string;
        }>;
        const draftAttachments = await Promise.all(
          payload.attachments.map(async (attachment) => {
            const row = fileRows.find((file) => file.id === attachment.id);
            if (!row || !isSupportedImageType(attachment.type)) {
              throw new Error("This message contains an invalid attachment.");
            }
            const fileResponse = await fetch(row.downloadUrl, { cache: "no-store" });
            if (!fileResponse.ok) throw new Error("An attachment could not be opened.");
            const bytes = await decryptFile(key, await fileResponse.arrayBuffer());
            const previewUrl = URL.createObjectURL(
              new Blob([copyToArrayBuffer(bytes)], { type: attachment.type }),
            );
            return {
              id: attachment.id,
              name: attachment.name,
              type: attachment.type,
              previewUrl,
              objectKey: row.objectKey,
              encryptedSize: row.encryptedSize,
            } satisfies DraftAttachment;
          }),
        );
        if (!active) {
          draftAttachments.forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl));
          return;
        }
        setUnlockAt(body.unlockAt as string);
        setNow(Date.now());
        setHtml(sanitizeMessageHtml(payload.html));
        setSender(payload.sender ?? "");
        setTheme(payload.theme ?? DEFAULT_CARD_THEME);
        setAttachments(draftAttachments);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [fragment, id, key, token, validLink]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl));
    };
  }, []);

  const save = useCallback(async () => {
    if (!token || !key || new Date(unlockAt).getTime() <= Date.now()) {
      setError("Messages cannot be edited after they unlock.");
      return;
    }
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      // Validate the sign-off before uploading anything.
      normalizeSenderName(sender);
      const savedAttachments: DraftAttachment[] = [];
      for (const attachment of attachments) {
        if (!attachment.file) {
          if (!attachment.objectKey || !attachment.encryptedSize) {
            throw new Error("An attachment is unavailable.");
          }
          savedAttachments.push(attachment);
          continue;
        }
        if (attachment.file.size > MAX_ATTACHMENT_BYTES) {
          throw new Error("Each image must be smaller than 10 MB.");
        }

        const uploadResponse = await fetch(`/api/messages/${id}/uploads`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        const upload = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(responseError(upload));
        const encryptedBytes = await encryptFile(key, attachment.file);
        const fileResponse = await fetch(upload.uploadUrl as string, {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: new Blob([copyToArrayBuffer(encryptedBytes)], { type: "application/octet-stream" }),
        });
        if (!fileResponse.ok) throw new Error("An encrypted image could not be uploaded.");
        savedAttachments.push({
          ...attachment,
          id: upload.id as string,
          file: undefined,
          objectKey: upload.objectKey as string,
          encryptedSize: encryptedBytes.byteLength,
        });
      }

      const encryptedPayload = await encryptText(
        key,
        JSON.stringify(
          createMessagePayload({ html, attachments: savedAttachments, sender, theme }),
        ),
      );
      const response = await fetch(`/api/messages/${id}/manage`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...encryptedPayload,
          attachments: savedAttachments.map(({ id, objectKey, encryptedSize }) => ({
            id,
            objectKey,
            encryptedSize,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(responseError(result));
      setAttachments(savedAttachments);
      setNotice("Changes saved. Your existing share link now shows the updated message.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The message could not be saved. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [attachments, html, id, key, sender, theme, token, unlockAt]);

  const removeMessage = useCallback(async () => {
    if (!token) return;
    if (!window.confirm("Delete this timed message? This cannot be undone.")) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/messages/${id}/manage`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(responseError(result));
      setStatus("deleted");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The message could not be deleted. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [id, token]);

  const unlocked = unlockAt !== "" && new Date(unlockAt).getTime() <= now;

  return (
    <main className="recipient-page management-page">
      <div className="links-corner">
        <LinksMenu />
      </div>
      <Link className="brand recipient-brand" href="/">
        <span className="brand-mark" aria-hidden="true">◷</span>
        <span>Letter for Later</span>
      </Link>
      <section className="manage-card">
        {fragment !== null && !validLink ? (
          <div className="unavailable-state">
            <p className="eyebrow">Private sender controls</p>
            <h1>This management link isn&apos;t available.</h1>
            <p>Check that you have the complete secret link. Lost management links cannot be recovered.</p>
            <Link className="button button-secondary" href="/">Back to Letter for Later</Link>
          </div>
        ) : null}
        {status === "loading" && fragment === null && <div className="loading-state"><span className="spinner" />Opening your private controls...</div>}
        {status === "loading" && fragment !== null && validLink && <div className="loading-state"><span className="spinner" />Opening your private controls...</div>}
        {status === "error" && fragment !== null && validLink && (
          <div className="unavailable-state">
            <div className="unavailable-icon" aria-hidden="true">🔐</div>
            <p className="eyebrow">Private sender controls</p>
            <h1>This management link isn&apos;t available.</h1>
            <p>Check that you have the complete secret link. Lost management links cannot be recovered.</p>
            <Link className="button button-secondary" href="/">Back to Letter for Later</Link>
          </div>
        )}
        {status === "deleted" && (
          <div className="unavailable-state">
            <div className="unavailable-icon" aria-hidden="true">✓</div>
            <p className="eyebrow">Message deleted</p>
            <h1>Your timed message is gone.</h1>
            <p>The share link will no longer open.</p>
            <Link className="button button-secondary" href="/">Create another message</Link>
          </div>
        )}
        {status === "ready" && (
          <>
            <div className="card-heading">
              <span className="step-badge">✎</span>
              <div>
                <p className="eyebrow">Private sender controls</p>
                <h1>Manage your note</h1>
              </div>
            </div>
            <div className={unlocked ? "unlock-status status-unlocked" : "unlock-status"}>
              <span aria-hidden="true">{unlocked ? "✦" : "◷"}</span>
              {unlocked
                ? `Unlocked ${formatLocalTime(unlockAt)}`
                : `Opens ${formatLocalTime(unlockAt)}`}
            </div>
            {unlocked && (
              <p className="locked-edit-note">
                This message has unlocked, so it can no longer be edited. You can still delete it before it expires.
              </p>
            )}
            <MessageComposer
              html={html}
              onHtmlChange={setHtml}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              onSubmit={() => void save()}
              submitLabel="Save changes"
              submitting={submitting}
              disabled={unlocked}
            >
              <SenderNameField
                value={sender}
                onChange={setSender}
                disabled={unlocked || submitting}
              />
              <ThemePicker
                value={theme}
                onChange={setTheme}
                html={html}
                sender={sender}
                disabled={unlocked || submitting}
              />
            </MessageComposer>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="save-notice" role="status">{notice}</p>}
            <div className="manage-actions">
              <button
                type="button"
                className="button button-danger"
                disabled={submitting}
                onClick={() => void removeMessage()}
              >
                Delete timed message
              </button>
              <p>Deletion is permanent. The public share link will stop working.</p>
            </div>
          </>
        )}
      </section>
      <p className="recipient-footer">Private link · Keep it somewhere safe</p>
    </main>
  );
}
