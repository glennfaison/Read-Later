"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  decryptFile,
  decryptText,
  copyToArrayBuffer,
  validateMessagePayload,
} from "@/lib/crypto";
import { isSupportedImageType, sanitizeMessageHtml } from "@/lib/content";
import { useUrlFragment } from "@/lib/use-url-fragment";

type RevealedAttachment = {
  id: string;
  name: string;
  url: string;
};

type RevealedMessage = {
  html: string;
  sender?: string;
  attachments: RevealedAttachment[];
};

type Status = "loading" | "countdown" | "unlocking" | "revealed" | "unavailable" | "error";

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

function Countdown({ until }: { until: number }) {
  const remaining = Math.max(0, until);
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);
  const segments = [
    { value: days, label: "days" },
    { value: hours, label: "hours" },
    { value: minutes, label: "minutes" },
    { value: seconds, label: "seconds" },
  ];

  return (
    <div className="countdown" aria-label={`${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`}>
      {segments.map((segment) => (
        <div className="countdown-segment" key={segment.label}>
          <strong>{String(segment.value).padStart(2, "0")}</strong>
          <span>{segment.label}</span>
        </div>
      ))}
    </div>
  );
}

export function PublicMessage({ id }: { id: string }) {
  const fragment = useUrlFragment();
  const key = fragment === null ? null : new URLSearchParams(fragment.slice(1)).get("key");
  const linkState =
    fragment === null
      ? "loading"
      : key && /^[A-Za-z0-9_-]{43}$/.test(key)
        ? "valid"
        : "invalid";
  const [status, setStatus] = useState<Status>("loading");
  const [unlockAt, setUnlockAt] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [message, setMessage] = useState<RevealedMessage | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (linkState !== "valid" || !key) return;
    let active = true;
    fetch(`/api/messages/${id}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const body = await response.json();
        if (typeof body.unlockAt !== "string") throw new Error("invalid");
        if (active) {
          setUnlockAt(body.unlockAt);
          setNow(Date.now());
          setStatus("countdown");
        }
      })
      .catch(() => {
        if (active) setStatus("unavailable");
      });
    return () => {
      active = false;
    };
  }, [id, key, linkState]);

  useEffect(() => {
    if (status !== "countdown") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const reveal = useCallback(async () => {
    if (!key || requested.current) return;
    requested.current = true;
    setStatus("unlocking");
    const objectUrls: string[] = [];
    try {
      let response: Response | undefined;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        response = await fetch(`/api/messages/${id}/content`, { cache: "no-store" });
        if (response.status !== 403 || attempt === 5) break;
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
      if (!response?.ok) throw new Error("The message could not be opened.");
      const body = await response.json();
      const encryptedText = await decryptText(key, {
        ciphertext: body.ciphertext as string,
        iv: body.iv as string,
      });
      const payload = validateMessagePayload(JSON.parse(encryptedText));
      const signedAttachments = new Map<string, string>(
        (body.attachments as Array<{ id: string; downloadUrl: string }>).map(
          (attachment) => [attachment.id, attachment.downloadUrl],
        ),
      );
      const attachments = await Promise.all(
        payload.attachments.map(async (attachment) => {
          if (!isSupportedImageType(attachment.type)) {
            throw new Error("This message contains an unsupported image.");
          }
          const downloadUrl = signedAttachments.get(attachment.id);
          if (!downloadUrl) throw new Error("An image could not be opened.");
          const fileResponse = await fetch(downloadUrl, { cache: "no-store" });
          if (!fileResponse.ok) throw new Error("An image could not be opened.");
          const plaintext = await decryptFile(key, await fileResponse.arrayBuffer());
          const url = URL.createObjectURL(
            new Blob([copyToArrayBuffer(plaintext)], { type: attachment.type }),
          );
          objectUrls.push(url);
          return {
            id: attachment.id,
            name: attachment.name,
            url,
          };
        }),
      );
      setMessage({
        html: sanitizeMessageHtml(payload.html),
        sender: payload.sender,
        attachments,
      });
      setStatus("revealed");
    } catch {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      requested.current = false;
      setStatus("error");
    }
  }, [id, key]);

  useEffect(() => {
    if (status !== "countdown" || !unlockAt || new Date(unlockAt).getTime() > now) return;
    const timer = window.setTimeout(() => void reveal(), 0);
    return () => window.clearTimeout(timer);
  }, [now, status, unlockAt, reveal]);

  useEffect(() => {
    return () => {
      message?.attachments.forEach((attachment) => URL.revokeObjectURL(attachment.url));
    };
  }, [message]);

  const remaining = unlockAt ? new Date(unlockAt).getTime() - now : 0;
  const displayStatus = linkState === "invalid" ? "unavailable" : status;

  return (
    <main className="recipient-page">
      <Link className="brand recipient-brand" href="/">
        <span className="brand-mark" aria-hidden="true">◷</span>
        <span>Letter for Later</span>
      </Link>
      <div className="recipient-card">
        {(displayStatus === "loading" || linkState === "loading") && <div className="loading-state"><span className="spinner" />Opening your note...</div>}
        {displayStatus === "countdown" && unlockAt && remaining > 0 && (
          <section className="waiting-state">
            <div className="envelope-art" aria-hidden="true"><span>✉</span><i>✦</i></div>
            <p className="eyebrow">A little note is waiting</p>
            <h1>Not quite yet.<br /><span>But soon.</span></h1>
            <p className="recipient-copy">Someone sent you a message to open at just the right moment.</p>
            <Countdown until={remaining} />
            <p className="unlock-local-time">
              Opens {formatLocalTime(unlockAt)}<br />
              <span>{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
            </p>
            <p className="encrypted-note"><span aria-hidden="true">🔒</span> The message stays private until unlock.</p>
          </section>
        )}
        {displayStatus === "unlocking" && (
          <div className="loading-state"><span className="spinner" />The moment is here. Opening your note...</div>
        )}
        {displayStatus === "revealed" && message && (
          <article className="revealed-state">
            <div className="revealed-flower" aria-hidden="true">✦</div>
            <p className="eyebrow">Right on time</p>
            <h1>A note for you</h1>
            <div
              className="message-content"
              dangerouslySetInnerHTML={{ __html: message.html }}
            />
            {message.sender && (
              <p className="revealed-signature">
                <span className="visually-hidden">Signed: </span>
                <span aria-hidden="true">— </span>
                {message.sender}
              </p>
            )}
            {message.attachments.length > 0 && (
              <div className="revealed-attachments">
                {message.attachments.map((attachment) => (
                  <figure key={attachment.id}>
                    <Image
                      src={attachment.url}
                      alt={attachment.name}
                      width={600}
                      height={400}
                      unoptimized
                    />
                    <figcaption>{attachment.name}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            <p className="revealed-footer">A little moment, made just for you ♡</p>
          </article>
        )}
        {displayStatus === "unavailable" && (
          <UnavailableState />
        )}
        {displayStatus === "error" && (
          <section className="unavailable-state">
            <div className="unavailable-icon" aria-hidden="true">✧</div>
            <p className="eyebrow">A small hiccup</p>
            <h1>We couldn&apos;t open this note.</h1>
            <p>Please check your connection and try again.</p>
            <button type="button" className="button button-secondary" onClick={() => {
              requested.current = false;
              if (unlockAt && new Date(unlockAt).getTime() <= Date.now()) void reveal();
              else setStatus("countdown");
            }}>
              Try again
            </button>
          </section>
        )}
      </div>
      <p className="recipient-footer">Made with care · <Link href="/">Create a note for someone</Link></p>
    </main>
  );
}

function UnavailableState() {
  return (
    <section className="unavailable-state">
      <div className="unavailable-icon" aria-hidden="true">✧</div>
      <p className="eyebrow">This link isn&apos;t available</p>
      <h1>We can&apos;t find this note.</h1>
      <p>It may have expired, been deleted, or the link may be incomplete.</p>
      <Link className="button button-secondary" href="/">Back to Letter for Later</Link>
    </section>
  );
}
