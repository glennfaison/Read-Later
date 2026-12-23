import { describe, expect, it } from "vitest";
import { trustPages } from "./site-content";

describe("public trust pages", () => {
  it.each(Object.entries(trustPages))("%s has at least 500 characters", (_name, page) => {
    expect(page.paragraphs.join(" ").length).toBeGreaterThanOrEqual(500);
  });

  it("explains the intended audience and trade-offs against common alternatives", () => {
    const about = trustPages.about;
    expect(about.sections.map((section) => section.heading)).toContain("Who it's for");
    expect(about.sections.map((section) => section.heading)).toContain(
      "How it compares to other ways to send a message",
    );
    expect(about.sections[1].items.map((item) => item.heading)).toEqual([
      "Scheduled email",
      "Scheduled chat messages",
      "Digital time capsules and journals",
    ]);
    expect(about.sections[0].items[1].body).toContain("not a fit for urgent communication");
  });
});
