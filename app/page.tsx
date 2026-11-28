import { Suspense } from "react";
import { getCatalog } from "@/lib/db";
import { getSessionState } from "@/lib/actions";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { connected, titles } = await getCatalog();
  const session = await getSessionState();
  return (
    <Suspense fallback={<p className="p-8 text-center">Loading U Stream…</p>}>
      <HomeClient
        titles={titles}
        connected={connected}
        signedIn={!!session.account}
      />
    </Suspense>
  );
}
