import { SITE_URL, SUPPORT_EMAIL } from "@/lib/site-config";

export const organizationStructuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "Letter for Later",
  url: SITE_URL,
  email: SUPPORT_EMAIL,
  knowsAbout: [
    "Encrypted timed messages",
    "Private timed messages",
    "Future messages",
  ],
  sameAs: ["https://github.com/glennfaison/letter-for-later"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: SUPPORT_EMAIL,
    availableLanguage: "English",
  },
};

export const softwareApplicationStructuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Letter for Later",
  description:
    "An accountless web application for writing a personal message, encrypting it in the browser, and sharing a link that unlocks at a chosen future time. Made for birthdays, milestones, and other personal moments, not scheduled delivery or notifications.",
  url: SITE_URL,
  applicationCategory: "CommunicationApplication",
  operatingSystem: "Web browser",
  keywords:
    "encrypted timed messages, accountless future messages, birthday messages, milestone messages",
  browserRequirements: "A modern desktop or mobile web browser.",
  publisher: { "@id": `${SITE_URL}/#organization` },
};
