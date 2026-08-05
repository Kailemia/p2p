import { redirect } from "next/navigation";
import Link from "next/link";
import { Swords, PlusCircle, MailOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { formatUsdt, timeAgo } from "@/lib/utils/format";
import type { Match } from "@/types";

export default async function MatchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single();

  // Incoming challenges (waiting for this user to accept).
  const { data: invites } = await supabase
    .from("matches")
    .select("*")
    .eq("status", "waiting")
    .eq("opponent_username", profile?.username ?? "")
    .neq("created_by", user.id)
    .order("created_at", { ascending: false });
  const incoming = (invites as Match[]) ?? [];

  // Resolve challenger usernames for incoming invites.
  const creatorIds = [...new Set(incoming.map((m) => m.created_by))];
  const { data: creators } = creatorIds.length
    ? await supabase.from("profiles").select("id, username").in("id", creatorIds)
    : { data: [] };
  const creatorMap = new Map(
    ((creators as Array<{ id: string; username: string }>) ?? []).map((c) => [c.id, c.username])
  );

  // All matches the user is part of.
  const { data: participantRows } = await supabase
    .from("match_participants")
    .select("match_id")
    .eq("user_id", user.id);
  const participantIds = (participantRows ?? []).map((r) => r.match_id);

  let myMatches: Match[] = [];
  if (participantIds.length === 0) {
    const { data } = await supabase
      .from("matches")
      .select("*")
      .eq("created_by", user.id)
      .order("created_at", { ascending: false });
    myMatches = (data as Match[]) ?? [];
  } else {
    const { data } = await supabase
      .from("matches")
      .select("*")
      .or(`created_by.eq.${user.id},id.in.(${participantIds.join(",")})`)
      .order("created_at", { ascending: false });
    myMatches = (data as Match[]) ?? [];
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Matches</h1>
          <p className="text-sm text-ink-muted">
            Challenge players and track your escrow matches.
          </p>
        </div>
        <Link href="/matches/create">
          <Button size="sm">
            <PlusCircle className="size-4" /> Create match
          </Button>
        </Link>
      </div>

      {/* Incoming challenges */}
      <Card>
        <CardHeader
          title="Incoming challenges"
          subtitle="Matches waiting for you to accept"
        />
        {incoming.length === 0 ? (
          <EmptyState
            icon={MailOpen}
            title="No incoming challenges"
            description="When another player challenges your username, it will appear here."
          />
        ) : (
          <div className="divide-y divide-border/60">
            {incoming.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {m.match_type === "friendly" ? "Friendly" : "Dream Team"} ·{" "}
                    {formatUsdt(m.stake)} stake
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Challenged by @{creatorMap.get(m.created_by) ?? "unknown"} · {timeAgo(m.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <MatchStatusBadge status={m.status} />
                  <Link href={`/matches/${m.id}`}>
                    <Button size="sm" variant="primary">
                      View & accept
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* My matches */}
      <Card>
        <CardHeader title="Your matches" subtitle="All matches you created or joined" />
        {myMatches.length === 0 ? (
          <EmptyState
            icon={Swords}
            title="No matches yet"
            description="Create your first match to get started."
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
            {myMatches.map((m) => (
              <Link
                key={m.id}
                href={`/matches/${m.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-surface-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {m.match_type === "friendly" ? "Friendly" : "Dream Team"} ·{" "}
                    {formatUsdt(m.stake)} stake
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    vs {m.opponent_username ?? "—"} · Pot {formatUsdt(m.pot)} ·{" "}
                    {timeAgo(m.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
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
