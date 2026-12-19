import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Letter for Later — A note from the future",
  description:
    "Write a heartfelt message, choose when it opens, and share a little moment worth waiting for.",
  applicationName: "Letter for Later",
  referrer: "no-referrer",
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
