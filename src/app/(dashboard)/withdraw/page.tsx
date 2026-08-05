import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { WithdrawForm } from "@/components/dashboard/WithdrawForm";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { formatUsdt, timeAgo, shortAddress } from "@/lib/utils/format";
import type { Withdrawal } from "@/types";

export default async function WithdrawPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: balance } = await supabase
    .from("balances")
    .select("available")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const withdrawals = (data as Withdrawal[]) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">Withdraw</h1>
        <p className="text-sm text-ink-muted">
          Request a payout of your available balance. Admin approval required.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Request withdrawal"
            subtitle={`Available balance: ${formatUsdt(Number(balance?.available ?? 0))}`}
          />
          <CardBody>
            <WithdrawForm />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Withdraw history" />
          {withdrawals.length === 0 ? (
            <EmptyState
              title="No withdrawals yet"
              description="Your withdrawal requests will appear here."
            />
          ) : (
            <div className="divide-y divide-border/60">
              {withdrawals.map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{formatUsdt(w.amount)}</p>
                    <p className="truncate text-xs text-ink-faint">
                      {shortAddress(w.wallet_address)} · {timeAgo(w.created_at)}
                    </p>
                  </div>
                  <StatusPill status={w.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-warning-soft text-warning",
    approved: "bg-brand-soft text-brand",
    rejected: "bg-danger-soft text-danger",
  };
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${map[status] ?? "bg-surface-2 text-ink-muted"}`}>
      {status}
    </span>
  );
}
