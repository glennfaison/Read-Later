import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://letter-for-later.vercel.app"),
  title: "Letter for Later — Encrypted timed messages",
  description:
    "Write a personal message now, choose when it unlocks, and share a link. Letter for Later is an accountless encrypted timed-message service for birthdays, milestones, and other future moments.",
  applicationName: "Letter for Later",
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f2e9" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1514" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
