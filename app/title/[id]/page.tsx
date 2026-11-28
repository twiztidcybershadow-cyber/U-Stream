import { notFound } from "next/navigation";
import { getTitle, getCatalog } from "@/lib/db";
import { getSessionState } from "@/lib/actions";
import DetailClient from "@/components/DetailClient";

export const dynamic = "force-dynamic";

export default async function TitlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const title = await getTitle(id);
  if (!title) notFound();
  const { titles } = await getCatalog();
  const session = await getSessionState();
  const allMusic = titles.filter((t) => t.type === "music");
  return (
    <DetailClient title={title} allMusic={allMusic} signedIn={!!session.account} />
  );
}
