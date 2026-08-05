import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { formatUsdt, timeAgo } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Match } from "@/types";

const FILTERS = [
  { value: "review", label: "Needs review" },
  { value: "pending_admin", label: "Pending admin" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

const ACTIVE = ["waiting", "accepted", "in_progress", "waiting_screenshots", "ai_reviewing"];

export default async function AdminMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter = "review" } = await searchParams;
  const admin = createAdminClient();

  let query = admin
    .from("matches")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (filter === "review") query = query.eq("needs_admin_review", true);
  else if (filter === "pending_admin") query = query.eq("status", "pending_admin");
  else if (filter === "active") query = query.in("status", ACTIVE);
  else if (filter === "completed") query = query.eq("status", "completed");
  else if (filter === "cancelled") query = query.eq("status", "cancelled");

  const { data } = await query;
  const matches = (data as Match[]) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Matches</h1>
          <p className="text-sm text-ink-muted">Review and manage all escrow matches.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={`/admin/matches?filter=${f.value}`}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                filter === f.value
                  ? "bg-brand text-[#04120c]"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      <Card>
        {matches.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ink-faint">
            No matches in this view.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {matches.map((m) => (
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
                    vs {m.opponent_username ?? "—"} · Pot {formatUsdt(m.pot)} ·{" "}
                    {timeAgo(m.updated_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {m.needs_admin_review && <Badge tone="red">Review</Badge>}
                  {m.ai_result && (
                    <Badge tone="blue">{String(m.ai_result).replaceAll("_", " ")}</Badge>
                  )}
                  <MatchStatusBadge status={m.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
