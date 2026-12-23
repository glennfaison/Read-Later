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
    "birthday message for later",
    "future message sharing",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "Letter for Later — Encrypted timed messages",
    description:
      "Write a personal message now, choose when it unlocks, and share a link. Made for birthdays, milestones, and other future moments—not scheduled delivery or notifications.",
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
