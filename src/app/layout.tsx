import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Letter for Later — A note from the future",
  description:
    "Write a heartfelt message, choose when it opens, and share a little moment worth waiting for.",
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
