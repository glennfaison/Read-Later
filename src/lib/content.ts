"use client";

import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "a",
  "br",
  "code",
  "em",
  "i",
  "li",
  "ol",
  "p",
  "s",
  "strong",
  "ul",
];

export function sanitizeMessageHtml(html: string): string {
  if (typeof window === "undefined") return "";
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "title"],
    FORBID_ATTR: ["style", "class", "id"],
  });
}

export function countMessageCharacters(html: string): number {
  const text =
    typeof window === "undefined"
      ? ""
      : new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
  return Array.from(text).length;
}

export function isSupportedImageType(type: string): boolean {
  return ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(type);
}
