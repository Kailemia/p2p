import Link from "next/link";
import {
  Users,
  ArrowDownToLine,
  ArrowUpFromLine,
  Swords,
  ShieldAlert,
  ChevronRight,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { formatUsdt, timeAgo } from "@/lib/utils/format";
import type { Deposit, Match, Withdrawal } from "@/types";

export default async function AdminOverviewPage() {
  const admin = createAdminClient();

  const [usersRes, depositsRes, withdrawalsRes, matchesRes, pendingMatchesRes, reviewRes] =
    await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin
        .from("deposits")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(10),
      admin
        .from("withdrawals")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(10),
      admin.from("matches").select("id", { count: "exact", head: true }),
      admin
        .from("matches")
        .select("*")
        .in("status", ["pending_admin", "disputed"])
        .order("updated_at", { ascending: false })
        .limit(10),
      admin
        .from("matches")
        .select("*")
        .eq("needs_admin_review", true)
        .limit(10),
    ]);

  const pendingDeposits = (depositsRes.data as Deposit[]) ?? [];
  const pendingWithdrawals = (withdrawalsRes.data as Withdrawal[]) ?? [];
  const pendingMatches = (pendingMatchesRes.data as Match[]) ?? [];
  const reviewMatches = (reviewRes.data as Match[]) ?? [];

  const stats = [
    {
      icon: Users,
      label: "Total users",
      value: usersRes.count ?? 0,
      href: "/admin/users",
    },
    {
      icon: ArrowDownToLine,
      label: "Pending deposits",
      value: pendingDeposits.length,
      href: "/admin/deposits",
    },
    {
      icon: ArrowUpFromLine,
      label: "Pending withdrawals",
      value: pendingWithdrawals.length,
      href: "/admin/withdrawals",
    },
    {
      icon: Swords,
      label: "Total matches",
      value: matchesRes.count ?? 0,
      href: "/admin/matches",
    },
  ];

  const needsReview = reviewMatches.length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">Admin panel</h1>
        <p className="text-sm text-ink-muted">
          Review deposits, withdrawals and match results. Nothing is paid out
          without your approval.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card transition group-hover:border-brand/40">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {s.label}
                </p>
                <s.icon className="size-4 text-brand" />
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{s.value}</p>
            </div>
          </Link>
        ))}
      </div>

      {needsReview > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-4">
          <ShieldAlert className="size-5 shrink-0 text-warning" />
          <p className="text-sm text-ink">
            <b>{needsReview}</b> match{needsReview > 1 ? "es" : ""} flagged for manual review
            due to conflicting or unclear AI results.
          </p>
        </div>
      )}

      {/* Pending matches */}
      <Card>
        <CardHeader
          title="Matches awaiting approval"
          subtitle="AI-reviewed matches ready for your decision"
          action={
            <Link href="/admin/matches">
              <Button variant="ghost" size="sm">
                All matches <ChevronRight className="size-3.5" />
              </Button>
            </Link>
          }
        />
        {pendingMatches.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-faint">
            No matches waiting for approval.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {pendingMatches.map((m) => (
              <Link
                key={m.id}
                href={`/admin/matches/${m.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-surface-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {m.match_type === "friendly" ? "Friendly" : "Dream Team"} ·{" "}
                    {formatUsdt(m.stake)} stake
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Pot {formatUsdt(m.pot)} · {timeAgo(m.updated_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.needs_admin_review && <Badge tone="red">Needs review</Badge>}
                  <MatchStatusBadge status={m.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending deposits */}
        <Card>
          <CardHeader
            title="Pending deposits"
            action={
              <Link href="/admin/deposits">
                <Button variant="ghost" size="sm">Manage</Button>
              </Link>
            }
          />
          {pendingDeposits.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-faint">
              No pending deposits.
            </p>
          ) : (
            <div className="divide-y divide-border/60">
              {pendingDeposits.slice(0, 5).map((d) => (
                <div key={d.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{formatUsdt(d.amount)}</p>
                    <p className="text-xs text-ink-faint">{timeAgo(d.created_at)}</p>
                  </div>
                  <Badge tone="yellow">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Pending withdrawals */}
        <Card>
          <CardHeader
            title="Pending withdrawals"
            action={
              <Link href="/admin/withdrawals">
                <Button variant="ghost" size="sm">Manage</Button>
              </Link>
            }
          />
          {pendingWithdrawals.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-faint">
              No pending withdrawals.
            </p>
          ) : (
            <div className="divide-y divide-border/60">
              {pendingWithdrawals.slice(0, 5).map((w) => (
                <div key={w.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{formatUsdt(w.amount)}</p>
                    <p className="text-xs text-ink-faint">{timeAgo(w.created_at)}</p>
                  </div>
                  <Badge tone="yellow">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
