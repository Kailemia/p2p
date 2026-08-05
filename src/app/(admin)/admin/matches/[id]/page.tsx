import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bot, Trophy, Swords, Percent, Wallet, ShieldAlert } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { MatchActions, type AdminMatchParticipant } from "@/components/admin/MatchActions";
import { formatUsdt, formatDate } from "@/lib/utils/format";
import { AI_RESULT_LABELS } from "@/types";
import type { Match, MatchParticipant, Screenshot } from "@/types";

export default async function AdminMatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: match } = await admin.from("matches").select("*").eq("id", id).single();
  if (!match) notFound();
  const m = match as Match;

  const { data: participantRows } = await admin
    .from("match_participants")
    .select("user_id, role, stake, has_uploaded, profile:profiles(username)")
    .eq("match_id", id);
  const participants = (participantRows as Array<
    MatchParticipant & { profile: { username: string } | null }
  >) ?? [];

  const { data: shotRows } = await admin
    .from("screenshots")
    .select("id, user_id, type, public_url")
    .eq("match_id", id);
  const screenshots = (shotRows as Screenshot[]) ?? [];

  const aiSummary = (m.ai_summary as {
    verdict?: { finalScore?: { playerA: string; playerB: string; scoreA: number; scoreB: number } };
  } | null) ?? null;

  const actionParticipants: AdminMatchParticipant[] = participants.map((p) => ({
    user_id: p.user_id,
    username: p.profile?.username ?? "player",
    role: p.role,
  }));

  const creator = participants.find((p) => p.role === "creator");
  const opponent = participants.find((p) => p.role === "opponent");

  return (
    <div className="space-y-8">
      <Link
        href="/admin/matches"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-brand"
      >
        <ArrowLeft className="size-4" /> Back to matches
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink">Admin · Match review</h1>
            <MatchStatusBadge status={m.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Created {formatDate(m.created_at)} · ID {m.id.slice(0, 8)}
          </p>
        </div>
        {m.needs_admin_review && (
          <Badge tone="red">
            <ShieldAlert className="size-3.5" /> Needs admin review
          </Badge>
        )}
      </div>

      {/* Money */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MoneyBox icon={Wallet} label="Pot" value={formatUsdt(m.pot)} />
        <MoneyBox icon={Swords} label="Stake" value={formatUsdt(m.stake)} />
        <MoneyBox icon={Percent} label="Platform fee" value={formatUsdt(m.platform_fee)} />
        <MoneyBox icon={Trophy} label="Winner payout" value={formatUsdt(m.winner_payout)} green />
      </div>

      {/* Players */}
      <div className="grid gap-4 lg:grid-cols-2">
        <PlayerBox
          label="Player A"
          username={creator?.profile?.username ?? "—"}
          uploaded={creator?.has_uploaded ?? false}
          winner={m.winner_id === creator?.user_id}
        />
        <PlayerBox
          label="Player B"
          username={opponent?.profile?.username ?? m.opponent_username ?? "—"}
          uploaded={opponent?.has_uploaded ?? false}
          winner={m.winner_id === opponent?.user_id}
        />
      </div>

      {/* AI result */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Bot className="size-4 text-brand" /> AI result
            </span>
          }
          subtitle={
            m.ai_confidence !== null ? `Confidence ${m.ai_confidence}%` : "No AI analysis yet"
          }
        />
        <CardBody className="space-y-4">
          {m.ai_result ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={m.needs_admin_review ? "red" : "green"}>
                  {AI_RESULT_LABELS[m.ai_result]}
                </Badge>
                {aiSummary?.verdict?.finalScore && (
                  <span className="text-sm font-medium text-ink">
                    Final score: {aiSummary.verdict.finalScore.playerA}{" "}
                    {aiSummary.verdict.finalScore.scoreA} –{" "}
                    {aiSummary.verdict.finalScore.scoreB}{" "}
                    {aiSummary.verdict.finalScore.playerB}
                  </span>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-faint">
              No AI verdict recorded. Both players must upload their screenshots
              first.
            </p>
          )}
        </CardBody>
      </Card>

      {/* Screenshots */}
      <Card>
        <CardHeader title="Uploaded screenshots" />
        <CardBody>
          <div className="grid gap-4 lg:grid-cols-2">
            {participants.map((p) => {
              const shots = screenshots.filter((s) => s.user_id === p.user_id);
              return (
                <div key={p.user_id} className="rounded-2xl border border-border bg-surface-2 p-4">
                  <p className="text-xs font-semibold text-ink">
                    {p.role === "creator" ? "Player A" : "Player B"} · {p.profile?.username ?? "—"}
                  </p>
                  {shots.length === 0 ? (
                    <p className="mt-3 text-xs text-ink-faint">No screenshots.</p>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {shots.map((s) => (
                        <a key={s.id} href={s.public_url ?? "#"} target="_blank" rel="noreferrer">
                          <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-border bg-base-raised">
                            {s.public_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={s.public_url}
                                alt={`${s.type} screenshot`}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-xs text-ink-faint">{s.type}</span>
                            )}
                          </div>
                          <p className="mt-1.5 text-center text-[11px] capitalize text-ink-muted">
                            {s.type}
                          </p>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Actions */}
      <Card className="border-brand/40">
        <CardHeader title="Admin actions" subtitle="Approve, reject, request new screenshots or cancel" />
        <CardBody>
          <MatchActions
            matchId={m.id}
            status={m.status}
            participants={actionParticipants}
            stake={m.stake}
          />
        </CardBody>
      </Card>
    </div>
  );
}

function MoneyBox({
  icon: Icon,
  label,
  value,
  green,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  green?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        <Icon className={`size-4 ${green ? "text-brand" : "text-ink-muted"}`} />
      </div>
      <p className={`mt-3 text-xl font-bold ${green ? "text-brand" : "text-ink"}`}>{value}</p>
    </div>
  );
}

function PlayerBox({
  label,
  username,
  uploaded,
  winner,
}: {
  label: string;
  username: string;
  uploaded: boolean;
  winner: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-card ${
        winner ? "border-brand/50 bg-brand-soft/20" : "border-border bg-surface"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        {winner && <Badge tone="green">Winner</Badge>}
      </div>
      <p className="mt-2 text-lg font-bold text-ink">@{username}</p>
      <p className="mt-1 text-xs text-ink-muted">
        Screenshots: <span className={uploaded ? "text-brand" : "text-ink-faint"}>{uploaded ? "Complete" : "Pending"}</span>
      </p>
    </div>
  );
}
