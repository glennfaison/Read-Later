import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "About | Letter for Later",
  description:
    "Learn how Letter for Later creates encrypted timed messages and how Share Links and Management Links work.",
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: `${SITE_URL}/about` },
};

export default function AboutPage() {
  return <InfoPage page="about" />;
}
