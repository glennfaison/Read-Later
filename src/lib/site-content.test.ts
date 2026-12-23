import { describe, expect, it } from "vitest";
import { trustPages } from "./site-content";

describe("public trust pages", () => {
  it.each(Object.entries(trustPages))("%s has at least 500 characters", (_name, page) => {
    expect(page.paragraphs.join(" ").length).toBeGreaterThanOrEqual(500);
  });
});
