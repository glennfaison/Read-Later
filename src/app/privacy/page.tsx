import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Privacy | Letter for Later",
  description:
    "Read how Letter for Later encrypts timed messages and handles message links, metadata, and expiration.",
  alternates: { canonical: "/privacy" },
  openGraph: { type: "website", url: `${SITE_URL}/privacy` },
};

export default function PrivacyPage() {
  return <InfoPage page="privacy" />;
}
