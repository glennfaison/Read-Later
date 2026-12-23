import type { Metadata } from "next";
import { ManagementClient } from "@/components/ManagementClient";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ManageMessagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ManagementClient id={id} />;
}
