import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Wallet,
  Lock,
  Swords,
  Trophy,
  ArrowDownToLine,
  ArrowUpFromLine,
  PlusCircle,
  History,
  Receipt,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { formatUsdt, formatDate, timeAgo } from "@/lib/utils/format";
import type { Deposit, Match, Transaction, Withdrawal } from "@/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: balance }, , depositsRes, withdrawalsRes, txRes, matchesRes] =
    await Promise.all([
      supabase
        .from("balances")
        .select("available, reserved")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single(),
      supabase
        .from("deposits")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("withdrawals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  // Matches the user is part of (created or participated).
  const { data: participantRows } = await supabase
    .from("match_participants")
    .select("match_id")
    .eq("user_id", user.id);
  const participantIds = (participantRows ?? []).map((r) => r.match_id);

  let matches: Match[] = [];
  if (participantIds.length === 0) {
    const { data } = await supabase
      .from("matches")
      .select("*")
      .eq("created_by", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    matches = (data as Match[]) ?? [];
  } else {
    const { data } = await supabase
      .from("matches")
      .select("*")
      .or(`created_by.eq.${user.id},id.in.(${participantIds.join(",")})`)
      .order("created_at", { ascending: false })
      .limit(5);
    matches = (data as Match[]) ?? [];
  }

  const deposits = (depositsRes.data as Deposit[]) ?? [];
  const withdrawals = (withdrawalsRes.data as Withdrawal[]) ?? [];
  const transactions = (txRes.data as Transaction[]) ?? [];

  const available = Number(balance?.available ?? 0);
  const reserved = Number(balance?.reserved ?? 0);
  const activeMatches = matches.filter((m) =>
    ["waiting", "accepted", "in_progress", "waiting_screenshots", "ai_reviewing", "pending_admin"].includes(m.status)
  ).length;
  const completedWins = matches.filter((m) => m.status === "completed" && m.winner_id === user.id).length;

  return (
    <div className="space-y-8">
      {/* Top row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
          <p className="text-sm text-ink-muted">Welcome back! Here&apos;s your escrow overview.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/deposit">
            <Button variant="secondary" size="sm">
              <ArrowDownToLine className="size-4" /> Deposit
            </Button>
          </Link>
          <Link href="/matches/create">
            <Button size="sm">
              <PlusCircle className="size-4" /> Create match
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Available balance"
          value={formatUsdt(available)}
          sub={`${formatUsdt(reserved)} locked in escrow`}
          tone="green"
        />
        <StatCard
          icon={Lock}
          label="Reserved in matches"
          value={formatUsdt(reserved)}
          tone="yellow"
        />
        <StatCard
          icon={Swords}
          label="Active matches"
          value={activeMatches}
          tone="default"
        />
        <StatCard
          icon={Trophy}
          label="Match wins"
          value={completedWins}
          tone="default"
        />
      </div>

      {/* Matches */}
      <Card>
        <CardHeader
          title="Your matches"
          subtitle="Recent and pending matches"
          action={
            <Link href="/matches">
              <Button variant="ghost" size="sm">
                View all
              </Button>
            </Link>
          }
        />
        {matches.length === 0 ? (
          <EmptyState
            icon={Swords}
            title="No matches yet"
            description="Create your first match and challenge a player by username."
            action={
              <Link href="/matches/create">
                <Button size="sm">
                  <PlusCircle className="size-4" /> Create match
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-border/60">
            {matches.map((m) => (
              <Link
                key={m.id}
                href={`/matches/${m.id}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-surface-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {m.match_type === "friendly" ? "Friendly" : "Dream Team"} · {formatUsdt(m.stake)} stake
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    vs {m.opponent_username ?? "—"} · {timeAgo(m.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden text-xs text-ink-faint sm:block">
                    Pot {formatUsdt(m.pot)}
                  </span>
                  <MatchStatusBadge status={m.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Deposits + withdrawals */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Deposit history"
            action={
              <Link href="/deposit">
                <Button variant="ghost" size="sm">
                  <ArrowDownToLine className="size-3.5" /> New deposit
                </Button>
              </Link>
            }
          />
          {deposits.length === 0 ? (
            <EmptyState title="No deposits yet" description="Deposit USDT (BEP20) to fund your balance." />
          ) : (
            <div className="divide-y divide-border/60">
              {deposits.map((d) => (
                <div key={d.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{formatUsdt(d.amount)}</p>
                    <p className="text-xs text-ink-faint">{timeAgo(d.created_at)}</p>
                  </div>
                  <StatusPill status={d.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Withdraw history"
            action={
              <Link href="/withdraw">
                <Button variant="ghost" size="sm">
                  <ArrowUpFromLine className="size-3.5" /> New withdrawal
                </Button>
              </Link>
            }
          />
          {withdrawals.length === 0 ? (
            <EmptyState title="No withdrawals yet" />
          ) : (
            <div className="divide-y divide-border/60">
              {withdrawals.map((w) => (
                <div key={w.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{formatUsdt(w.amount)}</p>
                    <p className="text-xs text-ink-faint">{timeAgo(w.created_at)}</p>
                  </div>
                  <StatusPill status={w.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Transaction ledger */}
      <Card>
        <CardHeader
          title="Recent transactions"
          subtitle="Your immutable ledger"
          action={
            <Link href="/profile">
              <Button variant="ghost" size="sm">Full history</Button>
            </Link>
          }
        />
        {transactions.length === 0 ? (
          <EmptyState icon={Receipt} title="No transactions yet" />
        ) : (
          <div className="divide-y divide-border/60">
            {transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-surface-2 text-ink-muted">
                    <History className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink capitalize">{t.type.replaceAll("_", " ")}</p>
                    <p className="text-xs text-ink-faint">
                      {t.reference ?? ""} · {formatDate(t.created_at)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    t.amount > 0 ? "text-brand" : t.amount < 0 ? "text-danger" : "text-ink-muted"
                  }`}
                >
                  {t.amount > 0 ? "+" : ""}
                  {formatUsdt(t.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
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
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${map[status] ?? "bg-surface-2 text-ink-muted"}`}>
      {status}
    </span>
  );
}
