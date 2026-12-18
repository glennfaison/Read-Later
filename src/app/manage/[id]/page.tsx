import { ManagementClient } from "@/components/ManagementClient";

export default async function ManageMessagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ManagementClient id={id} />;
}
