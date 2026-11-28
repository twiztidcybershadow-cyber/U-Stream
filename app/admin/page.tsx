import { requireAdmin } from "@/lib/auth";
import { getAccounts, getCatalog, getStats } from "@/lib/db";
import { getSessionState } from "@/lib/actions";
import AdminPanel from "@/components/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSessionState();
  if (!session.connected) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl font-bold">Admin Panel</h1>
        <p className="mt-2 text-[var(--muted)]">
          The database is not connected, so the Admin Panel is unavailable.
          Set the Supabase env vars first (see README).
        </p>
      </div>
    );
  }
  const admin = await requireAdmin();
  if (!admin) {
    return (
      <div className="card p-8 text-center">
        <h1 className="text-xl font-bold">Admin Panel</h1>
        <p className="mt-2 text-[var(--muted)]">
          {session.account
            ? `Signed in as ${session.account.username} — only the TwiztidCyberShadow account can use the Admin Panel.`
            : "Sign in as TwiztidCyberShadow to use the Admin Panel."}
        </p>
      </div>
    );
  }
  const { titles } = await getCatalog();
  const accounts = await getAccounts();
  const stats = await getStats();
  return <AdminPanel titles={titles} accounts={accounts} stats={stats} />;
}
