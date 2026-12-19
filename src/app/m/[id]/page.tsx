import { PublicMessage } from "@/components/PublicMessage";

export default async function PublicMessagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicMessage id={id} />;
}
