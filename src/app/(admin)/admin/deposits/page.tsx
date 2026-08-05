import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DepositActions } from "@/components/admin/DepositActions";
import { formatUsdt, timeAgo, shortAddress } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Deposit } from "@/types";

type DepositWithUser = Deposit & { user: { username: string } | null };

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default async function AdminDepositsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "pending" } = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("deposits")
    .select("*, user:profiles(username)")
    .order("created_at", { ascending: false });
  if (status !== "all") {
    query = query.eq("status", status);
  }
  const { data } = await query;
  const deposits = (data as DepositWithUser[]) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Deposits</h1>
          <p className="text-sm text-ink-muted">Verify USDT deposits (BEP20).</p>
        </div>
        <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
          {TABS.map((t) => (
            <Link
              key={t.value}
              href={`/admin/deposits?status=${t.value}`}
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
        {deposits.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-faint">
            No deposits in this view.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-ink-faint">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Tx hash</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {deposits.map((d) => (
                  <tr key={d.id} className="transition hover:bg-surface-2">
                    <td className="px-5 py-3.5 font-medium text-ink">
                      @{d.user?.username ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-ink">{formatUsdt(d.amount)}</td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {shortAddress(d.tx_hash, 8)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {timeAgo(d.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          d.status === "approved"
                            ? "green"
                            : d.status === "rejected"
                            ? "red"
                            : "yellow"
                        }
                      >
                        {d.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {d.status === "pending" ? (
                        <DepositActions depositId={d.id} />
                      ) : (
                        <span className="text-xs text-ink-faint">
                          {d.admin_note ?? "—"}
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
