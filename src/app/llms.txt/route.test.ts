import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("llms.txt", () => {
  it("serves Markdown agent guidance as plain text", async () => {
    const response = GET();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/plain");
    expect(body).toContain("## When to use this service");
    expect(body).toMatch(/do not call its internal endpoints/i);
  });
});
