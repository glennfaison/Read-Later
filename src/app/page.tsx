import { HomeClient } from "@/components/HomeClient";
import type { Metadata } from "next";
import {
  organizationStructuredData,
  softwareApplicationStructuredData,
} from "@/lib/site-schema";
import { SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  keywords: [
    "encrypted timed messages",
    "private timed messages",
    "future messages",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "Letter for Later — Encrypted timed messages",
    description:
      "Create an encrypted timed message, choose when it unlocks, and share a private note for a moment worth waiting for.",
  },
};

export default function HomePage() {
  const structuredData = [
    organizationStructuredData,
    softwareApplicationStructuredData,
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <HomeClient />
    </>
  );
}
