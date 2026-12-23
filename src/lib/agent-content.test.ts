import { describe, expect, it } from "vitest";
import {
  createAgentMarkdownResponse,
  prefersMarkdown,
} from "./agent-content";

describe("Markdown negotiation", () => {
  it("prefers Markdown when explicitly requested over HTML", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html;q=0.8")).toBe(true);
  });

  it("keeps HTML for HTML-only and equally preferred requests", () => {
    expect(prefersMarkdown("text/html")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0.7, text/html")).toBe(false);
    expect(prefersMarkdown("*/*")).toBe(false);
  });

  it("returns Markdown at the homepage and a linked Markdown 404 for unknown paths", async () => {
    const homepage = createAgentMarkdownResponse(
      new Request("https://letter-for-later.vercel.app/", {
        headers: { Accept: "text/markdown" },
      }),
    );
    const missingPage = createAgentMarkdownResponse(
      new Request("https://letter-for-later.vercel.app/not-a-real-page", {
        headers: { Accept: "text/markdown" },
      }),
    );

    expect(homepage?.status).toBe(200);
    expect(homepage?.headers.get("Content-Type")).toContain("text/markdown");
    expect(homepage?.headers.get("Vary")).toBe("Accept");
    expect(await homepage?.text()).toContain("Encrypted timed messages");

    expect(missingPage?.status).toBe(404);
    expect(missingPage?.headers.get("Content-Type")).toContain("text/markdown");
    const body = await missingPage?.text();
    expect(body).toMatch(/\[[^\]]+\]\(https:\/\/letter-for-later\.vercel\.app\/(?:llms\.txt|sitemap\.xml)\)/);
    expect(body?.length).toBeGreaterThanOrEqual(20);
  });

  it("leaves known application routes to their existing handlers", () => {
    const htmlRequest = new Request("https://letter-for-later.vercel.app/about", {
      headers: { Accept: "text/markdown" },
    });
    expect(createAgentMarkdownResponse(htmlRequest)).toBeNull();
  });
});
