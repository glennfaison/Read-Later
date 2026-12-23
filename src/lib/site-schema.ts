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
    "A web application for creating encrypted timed messages that unlock at a chosen future time.",
  url: SITE_URL,
  applicationCategory: "CommunicationApplication",
  operatingSystem: "Web browser",
  keywords:
    "encrypted timed messages, private timed messages, future messages",
  browserRequirements: "A modern desktop or mobile web browser.",
  publisher: { "@id": `${SITE_URL}/#organization` },
};
