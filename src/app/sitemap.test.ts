import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";

describe("public sitemap", () => {
  it("lists only canonical, public pages with last-modified dates", () => {
    const entries = sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://letter-for-later.vercel.app",
      "https://letter-for-later.vercel.app/about",
      "https://letter-for-later.vercel.app/contact",
      "https://letter-for-later.vercel.app/privacy",
    ]);
    expect(entries.every((entry) => entry.lastModified instanceof Date)).toBe(true);
  });
});
