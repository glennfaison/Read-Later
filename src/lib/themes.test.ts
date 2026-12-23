import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/messages/[id]/route";
import { MessageCard } from "@/components/MessageCard";
import {
  createEncryptionKey,
  createMessagePayload,
  decryptText,
  encryptText,
  validateMessagePayload,
} from "./crypto";
import { CARD_THEMES } from "./themes";

const stored = vi.hoisted(() => ({ row: {} as Record<string, unknown> }));

vi.mock("@/lib/db", () => ({
  getDatabase: () => ({
    select: () => ({
      from: () => ({ where: () => ({ limit: async () => [stored.row] }) }),
    }),
  }),
}));

const base = { html: "<p>Happy holidays</p>", attachments: [] };

async function roundTrip(payload: unknown) {
  const key = createEncryptionKey();
  const encrypted = await encryptText(key, JSON.stringify(payload));
  return validateMessagePayload(JSON.parse(await decryptText(key, encrypted)));
}

describe("card themes", () => {
  it("omits the neutral default from the payload", () => {
    expect(createMessagePayload({ ...base, theme: "neutral" })).not.toHaveProperty("theme");
    expect(createMessagePayload(base)).not.toHaveProperty("theme");
  });

  it("renders legacy payloads with the neutral design", async () => {
    const legacy = await roundTrip({ version: 1, ...base });
    expect(legacy).not.toHaveProperty("theme");
    const markup = renderToStaticMarkup(createElement(MessageCard, legacy));
    expect(markup).toContain('data-card-theme="neutral"');
    expect(markup).toContain(base.html);
  });

  it.each(CARD_THEMES.map((theme) => theme.id))("restores and renders %s", async (theme) => {
    const opened = await roundTrip(createMessagePayload({ ...base, theme }));
    const markup = renderToStaticMarkup(createElement(MessageCard, opened));
    expect(markup).toContain(`data-card-theme="${theme}"`);
  });

  it("renders the christmas theme in a styled envelope", async () => {
    const opened = await roundTrip(createMessagePayload({ ...base, theme: "christmas" }));
    const markup = renderToStaticMarkup(createElement(MessageCard, opened));
    expect(markup).toContain('data-card-theme="christmas"');
    expect(markup).toContain("christmas-envelope");
    expect(markup).toContain("christmas-envelope-body");
    expect(markup).toContain("christmas-envelope-ribbon");
    expect(markup).toContain("christmas-bauble");
    expect(markup).toContain("christmas-holly");
    expect(markup).toContain(base.html);
  });

  it.each(["<style>", "constructor", 7, null])(
    "falls back to neutral for the unknown value %s",
    async (theme) => {
      await expect(roundTrip({ version: 1, ...base, theme })).resolves.not.toHaveProperty("theme");
    },
  );

  it("keeps the theme out of the pre-unlock response", async () => {
    const key = createEncryptionKey();
    const unlockAt = new Date(Date.now() + 60_000);
    stored.row = {
      ...(await encryptText(
        key,
        JSON.stringify(createMessagePayload({ ...base, theme: "valentine" })),
      )),
      unlockAt,
      expiresAt: new Date(unlockAt.getTime() + 60_000),
      ready: true,
    };

    const response = await GET(new Request("https://letter-for-later.example"), {
      params: Promise.resolve({ id: "abcdefghijklmnopqrstuvwx" }),
    });

    await expect(response.json()).resolves.toEqual({ unlockAt: unlockAt.toISOString() });
  });
});
