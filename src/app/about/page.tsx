import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "About | Letter for Later",
  description:
    "Who Letter for Later is for, how encrypted timed messages work, and how they compare with scheduled email, chat, and digital time capsules.",
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: `${SITE_URL}/about` },
};

export default function AboutPage() {
  return <InfoPage page="about" />;
}
