import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Search } from "lucide-react";
import { formatUsdt, formatDate } from "@/lib/utils/format";

interface UserRow {
  id: string;
  username: string;
  email: string;
  is_admin: boolean;
  created_at: string;
  balance: { available: number; reserved: number } | null;
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("profiles")
    .select("id, username, email, is_admin, created_at, balance:balances(available, reserved)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (q?.trim()) {
    query = query.ilike("username", `%${q.trim()}%`);
  }

  const { data } = await query;
  const users = (data as UserRow[]) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Users</h1>
        <p className="text-sm text-ink-muted">
          Search players and view their balances.
        </p>
      </div>

      <form method="get" className="flex max-w-md gap-2">
        <div className="flex-1">
          <Input
            name="q"
            placeholder="Search by username…"
            defaultValue={q ?? ""}
            className="p2-input"
          />
        </div>
        <Button type="submit" variant="secondary">
          <Search className="size-4" /> Search
        </Button>
      </form>

      <Card>
        {users.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-faint">
            No users found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-ink-faint">
                  <th className="px-5 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Available</th>
                  <th className="px-4 py-3 font-medium">Reserved</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {users.map((u) => (
                  <tr key={u.id} className="transition hover:bg-surface-2">
                    <td className="px-5 py-3.5 font-medium text-ink">@{u.username}</td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">{u.email}</td>
                    <td className="px-4 py-3.5 text-brand">{formatUsdt(u.balance?.available ?? 0)}</td>
                    <td className="px-4 py-3.5 text-warning">{formatUsdt(u.balance?.reserved ?? 0)}</td>
                    <td className="px-4 py-3.5">
                      {u.is_admin ? (
                        <Badge tone="purple">Admin</Badge>
                      ) : (
                        <Badge tone="gray">Player</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-muted">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
