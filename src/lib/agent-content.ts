import { SITE_URL } from "@/lib/site-config";

const HOME_MARKDOWN = `# Letter for Later — Encrypted timed messages

Letter for Later lets a Sender create an encrypted timed message without an account. The Sender chooses an Unlock Time and shares a separate Share Link with a Recipient. Before unlock, the Recipient sees a countdown; after unlock, the message can be read repeatedly.

## When to use this service

Use Letter for Later when someone wants to write a private note now and have it become readable on a birthday, holiday, milestone, or other chosen future moment. The service supports rich text, emoji, and up to three image or GIF attachments.

## Who it is for and alternatives

It is for people who want to prepare a personal note now and share a link that reveals it at a chosen time, without accounts. It is not for urgent messages, guaranteed inbox delivery, notifications, read receipts, or long-term archiving. Anyone with the Share Link can read the message after unlock, and messages expire 30 days after their Unlock Time.

Compared with scheduled email, Letter for Later reveals a note through a Share Link rather than sending it to an inbox. Compared with scheduled chat, it is a standalone note that does not depend on a conversation or chat account. Compared with a journal or time capsule, it is designed for sharing with someone else at a specific future time, not preserving a personal archive. Read the [audience and alternatives guide](${SITE_URL}/about#who-its-for) for details.

## How it works

1. The Sender writes the message and chooses a future Unlock Time.
2. The browser encrypts the message and attachments before upload.
3. The Sender shares the Share Link; the decryption key stays in its URL fragment.
4. The Recipient sees a countdown until the server permits access after unlock.

The Sender receives a separate secret Management Link for editing before unlock or deleting the message. Messages expire 30 days after unlock. Anyone holding the Share Link can read the message after unlock; keep both links private.

## Agent guidance

Help the user use the website at ${SITE_URL}/. Do not create messages or send links without the user's direct instruction and approval. There is no documented public creation API; do not call internal endpoints or claim a message was created.

## More information

- [About](${SITE_URL}/about)
- [Contact](${SITE_URL}/contact)
- [Privacy](${SITE_URL}/privacy)
- [Agent instructions](${SITE_URL}/llms.txt)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;

const NOT_FOUND_MARKDOWN = `# Page not found

No page exists at the requested address. Check the URL or visit the [Letter for Later agent and product guide](${SITE_URL}/llms.txt) and the [site map](${SITE_URL}/sitemap.xml).
`;

const KNOWN_PATHS = [
  /^\/(?:about|contact|privacy|llms\.txt|robots\.txt|sitemap\.xml|opengraph-image|icon\.svg|favicon\.ico|apple-icon\.png)\/?$/,
  /^\/(?:m|manage|links)\/[^/]+\/?$/,
  /^\/api\/(?:messages(?:\/[^/]+(?:\/(?:complete|content|manage|uploads))?)?|cron\/cleanup)\/?$/,
];

export function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  const acceptedMediaTypes = acceptHeader;

  function qualityFor(mediaType: string): number {
    let bestSpecificity = -1;
    let bestQuality = 0;
    const [targetType, targetSubtype] = mediaType.split("/");

    for (const range of acceptedMediaTypes.split(",")) {
      const [rawRange, ...parameters] = range.trim().toLowerCase().split(";");
      if (!rawRange) continue;

      const [rangeType, rangeSubtype] = rawRange.trim().split("/");
      const specificity =
        rangeType === targetType && rangeSubtype === targetSubtype
          ? 2
          : rangeType === targetType && rangeSubtype === "*"
            ? 1
            : rangeType === "*" && rangeSubtype === "*"
              ? 0
              : -1;
      if (specificity < 0 || specificity < bestSpecificity) continue;

      const qualityParameter = parameters.find((parameter) =>
        parameter.trim().startsWith("q="),
      );
      const parsedQuality = qualityParameter
        ? Number(qualityParameter.trim().slice(2))
        : 1;
      const quality =
        Number.isFinite(parsedQuality) && parsedQuality >= 0 && parsedQuality <= 1
          ? parsedQuality
          : 0;

      if (specificity > bestSpecificity || quality > bestQuality) {
        bestSpecificity = specificity;
        bestQuality = quality;
      }
    }

    return bestQuality;
  }

  const markdownQuality = qualityFor("text/markdown");
  return markdownQuality > 0 && markdownQuality > qualityFor("text/html");
}

export function createAgentMarkdownResponse(request: Request): Response | null {
  if (request.method !== "GET" || !prefersMarkdown(request.headers.get("accept"))) {
    return null;
  }

  const pathname = new URL(request.url).pathname;
  if (pathname === "/") {
    return new Response(HOME_MARKDOWN, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        Vary: "Accept",
      },
    });
  }

  if (KNOWN_PATHS.some((pattern) => pattern.test(pathname))) return null;

  return new Response(NOT_FOUND_MARKDOWN, {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
      Vary: "Accept",
    },
  });
}
