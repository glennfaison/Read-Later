import type { Metadata } from "next";
import { PublicMessage } from "@/components/PublicMessage";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PublicMessagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicMessage id={id} />;
}
