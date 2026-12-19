import { describe, expect, it } from "vitest";
import { MAX_JSON_BODY_BYTES, readJson } from "./api";

describe("readJson", () => {
  it("parses JSON with an application/json content type", async () => {
    const request = new Request("https://letter-for-later.example/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ sendNow: true }),
    });

    await expect(readJson(request)).resolves.toEqual({ sendNow: true });
  });

  it("rejects non-JSON content types", async () => {
    const request = new Request("https://letter-for-later.example/api/messages", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "{}",
    });

    await expect(readJson(request)).rejects.toMatchObject({ status: 415 });
  });

  it("rejects oversized streamed bodies even without a content-length header", async () => {
    const request = new Request("https://letter-for-later.example/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: " ".repeat(MAX_JSON_BODY_BYTES + 1),
    });

    expect(request.headers.has("content-length")).toBe(false);
    await expect(readJson(request)).rejects.toMatchObject({ status: 413 });
  });
});
