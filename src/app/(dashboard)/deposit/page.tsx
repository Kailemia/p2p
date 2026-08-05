import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DepositForm } from "@/components/dashboard/DepositForm";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { formatUsdt, timeAgo } from "@/lib/utils/format";
import type { Deposit } from "@/types";

export default async function DepositPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("deposits")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const deposits = (data as Deposit[]) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">Deposit</h1>
        <p className="text-sm text-ink-muted">
          Fund your balance with USDT (BEP20). Admin verification required.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Make a deposit" />
          <CardBody>
            <DepositForm />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Deposit history" />
          {deposits.length === 0 ? (
            <EmptyState
              title="No deposits yet"
              description="Your submitted deposits will appear here."
            />
          ) : (
            <div className="divide-y divide-border/60">
              {deposits.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{formatUsdt(d.amount)}</p>
                    <p className="truncate text-xs text-ink-faint">
                      {d.tx_hash.slice(0, 12)}… · {timeAgo(d.created_at)}
                    </p>
                  </div>
                  <StatusPill status={d.status} />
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
