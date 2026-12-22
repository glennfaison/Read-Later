"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { MAX_ATTACHMENTS, MAX_ATTACHMENT_BYTES } from "@/lib/message-rules";
import { countMessageCharacters, isSupportedImageType } from "@/lib/content";
import { RichTextEditor } from "./RichTextEditor";

export type DraftAttachment = {
  id: string;
  name: string;
  type: string;
  previewUrl: string;
  file?: File;
  objectKey?: string;
  encryptedSize?: number;
};

type Props = {
  html: string;
  onHtmlChange: (html: string) => void;
  attachments: DraftAttachment[];
  onAttachmentsChange: (attachments: DraftAttachment[]) => void;
  onSubmit: () => void;
  submitLabel: string;
  submitting: boolean;
  disabled?: boolean;
  /** Extra buttons shown beside "Add image or GIF" (e.g. the schedule picker). */
  actions?: ReactNode;
  children?: ReactNode;
};

export function MessageComposer({
  html,
  onHtmlChange,
  attachments,
  onAttachmentsChange,
  onSubmit,
  submitLabel,
  submitting,
  disabled = false,
  actions,
  children,
}: Props) {
  const [fileError, setFileError] = useState("");
  const [characterCount, setCharacterCount] = useState(() =>
    countMessageCharacters(html),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function addFiles(files: FileList | null) {
    if (!files) return;
    setFileError("");
    const selected = Array.from(files);
    if (attachments.length + selected.length > MAX_ATTACHMENTS) {
      setFileError(`You can add up to ${MAX_ATTACHMENTS} images or GIFs.`);
      return;
    }

    if (selected.some((file) => !isSupportedImageType(file.type))) {
      setFileError("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (selected.some((file) => file.size === 0 || file.size > MAX_ATTACHMENT_BYTES)) {
      setFileError("Each image must be smaller than 10 MB.");
      return;
    }

    const next: DraftAttachment[] = selected.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return {
        id: crypto.randomUUID().replaceAll("-", ""),
        name: file.name.slice(0, 200),
        type: file.type,
        previewUrl,
        file,
      };
    });
    onAttachmentsChange([...attachments, ...next]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeAttachment(id: string) {
    const removed = attachments.find((attachment) => attachment.id === id);
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
      previewUrls.current.delete(removed.previewUrl);
    }
    onAttachmentsChange(attachments.filter((attachment) => attachment.id !== id));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!disabled && !submitting && characterCount <= 5000) onSubmit();
  }

  return (
    <form className="composer" onSubmit={submit}>
      <div className="field-label-row">
        <label className="field-label" htmlFor="message-content">
          Your message
        </label>
        <span className={characterCount > 5000 ? "character-count over-limit" : "character-count"}>
          {characterCount.toLocaleString()} / 5,000
        </span>
      </div>
      <RichTextEditor
        value={html}
        onChange={(value) => {
          onHtmlChange(value);
          setCharacterCount(countMessageCharacters(value));
        }}
        disabled={disabled}
      />
      {attachments.length > 0 && (
        <div className="attachment-list" aria-label="Attached images">
          {attachments.map((attachment) => (
            <div className="attachment-preview" key={attachment.id}>
              <Image
                src={attachment.previewUrl}
                alt=""
                width={39}
                height={39}
                unoptimized
              />
              <span title={attachment.name}>{attachment.name}</span>
              {!disabled && (
                <button
                  type="button"
                  className="remove-attachment"
                  aria-label={`Remove ${attachment.name}`}
                  onClick={() => removeAttachment(attachment.id)}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!disabled && (
        <div className="attachment-actions">
          <input
            ref={inputRef}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => addFiles(event.currentTarget.files)}
            aria-label="Choose images or GIFs"
          />
          <button
            type="button"
            className="button button-quiet"
            onClick={() => inputRef.current?.click()}
            disabled={attachments.length >= MAX_ATTACHMENTS}
          >
            <span aria-hidden="true">＋</span> Add image or GIF
          </button>
          {actions}
          <span className="field-hint">Up to 3 images · 10 MB each</span>
        </div>
      )}
      {fileError && <p className="form-error" role="alert">{fileError}</p>}
      {/* Extra form fields follow the message so that writing is always the
          first thing a Sender sees and does. */}
      {children}
      <button
        type="submit"
        className="button button-primary composer-submit"
        disabled={disabled || submitting || characterCount > 5000}
      >
        {submitting ? <span className="spinner" aria-hidden="true" /> : null}
        {submitting ? "Working..." : submitLabel}
      </button>
    </form>
  );
}
