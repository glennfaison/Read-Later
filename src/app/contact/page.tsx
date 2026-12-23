import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Contact | Letter for Later",
  description: "Contact Letter for Later with service questions or feedback.",
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", url: `${SITE_URL}/contact` },
};

export default function ContactPage() {
  return <InfoPage page="contact" />;
}
