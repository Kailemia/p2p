import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { WithdrawalActions } from "@/components/admin/WithdrawalActions";
import { formatUsdt, timeAgo, shortAddress } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Withdrawal } from "@/types";

type WithdrawalWithUser = Withdrawal & { user: { username: string } | null };

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default async function AdminWithdrawalsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "pending" } = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("withdrawals")
    .select("*, user:profiles(username)")
    .order("created_at", { ascending: false });
  if (status !== "all") {
    query = query.eq("status", status);
  }
  const { data } = await query;
  const withdrawals = (data as WithdrawalWithUser[]) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Withdrawals</h1>
          <p className="text-sm text-ink-muted">Approve USDT payout requests.</p>
        </div>
        <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
          {TABS.map((t) => (
            <Link
              key={t.value}
              href={`/admin/withdrawals?status=${t.value}`}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                status === t.value
                  ? "bg-brand text-[#04120c]"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      <Card>
        {withdrawals.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-faint">
            No withdrawals in this view.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-ink-faint">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Wallet</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="transition hover:bg-surface-2">
                    <td className="px-5 py-3.5 font-medium text-ink">
                      @{w.user?.username ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-ink">{formatUsdt(w.amount)}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-muted">
                      {shortAddress(w.wallet_address, 10)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {timeAgo(w.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          w.status === "approved"
                            ? "green"
                            : w.status === "rejected"
                            ? "red"
                            : "yellow"
                        }
                      >
                        {w.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {w.status === "pending" ? (
                        <WithdrawalActions withdrawalId={w.id} />
                      ) : (
                        <span className="text-xs text-ink-faint">
                          {w.admin_note ?? "—"}
                        </span>
                      )}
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
