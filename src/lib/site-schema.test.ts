import { describe, expect, it } from "vitest";
import {
  organizationStructuredData,
  softwareApplicationStructuredData,
} from "./site-schema";

describe("homepage structured data", () => {
  it("provides the application identity and organization contact email", () => {
    expect(softwareApplicationStructuredData["@type"]).toBe("SoftwareApplication");
    expect(softwareApplicationStructuredData.name).toBe("Letter for Later");
    expect(softwareApplicationStructuredData.description).toContain(
      "accountless web application",
    );
    expect(softwareApplicationStructuredData.description).toContain("birthdays");
    expect(softwareApplicationStructuredData.description).toContain(
      "not scheduled delivery or notifications",
    );
    expect(softwareApplicationStructuredData.url).toBe(
      "https://letter-for-later.vercel.app",
    );
    expect(organizationStructuredData["@type"]).toBe("Organization");
    expect(organizationStructuredData.contactPoint.email).toBe(
      "glennfaison@gmail.com",
    );
    expect(organizationStructuredData.knowsAbout).toContain(
      "Encrypted timed messages",
    );
    expect(organizationStructuredData.sameAs).toContain(
      "https://github.com/glennfaison/letter-for-later",
    );
  });
});
