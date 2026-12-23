import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("publishes the sitemap and excludes private routes from crawling", () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules[0] : result.rules;

    expect(result.sitemap).toBe("https://letter-for-later.vercel.app/sitemap.xml");
    expect(rules).toMatchObject({
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/manage/", "/links/"],
    });
  });
});
