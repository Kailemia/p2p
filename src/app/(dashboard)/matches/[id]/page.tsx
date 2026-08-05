import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Trophy,
  Swords,
  Lock,
  Percent,
  Wallet,
  Bot,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MatchStatusBadge } from "@/components/shared/MatchStatusBadge";
import { AcceptMatchButton } from "@/components/matches/AcceptMatchButton";
import { ScreenshotUploader } from "@/components/matches/ScreenshotUploader";
import { formatUsdt, formatDate } from "@/lib/utils/format";
import { AI_RESULT_LABELS } from "@/types";
import type { Match, MatchParticipant, Screenshot } from "@/types";

const UPLOADABLE = ["accepted", "in_progress", "waiting_screenshots"];

type ParticipantWithProfile = MatchParticipant & {
  profile: { username: string } | null;
};

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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

  const { data: match } = await supabase
    .from("matches")
    .select("*")
    .eq("id", id)
    .single();
  if (!match) notFound();
  const m = match as Match;

  const { data: participantRows } = await supabase
    .from("match_participants")
    .select("user_id, role, stake, has_uploaded, profile:profiles(username)")
    .eq("match_id", id);
  const participants = (participantRows as ParticipantWithProfile[]) ?? [];

  const { data: shotRows } = await supabase
    .from("screenshots")
    .select("id, user_id, type, public_url")
    .eq("match_id", id);
  const screenshots = (shotRows as Screenshot[]) ?? [];

  const creator = participants.find((p) => p.role === "creator");
  const opponent = participants.find((p) => p.role === "opponent");
  const isParticipant = participants.some((p) => p.user_id === user.id);
  const myScreenshots = screenshots.filter((s) => s.user_id === user.id);
  const canUpload = isParticipant && UPLOADABLE.includes(m.status);

  // Is this user the intended opponent (can still accept)?
  const isPendingOpponent =
    m.status === "waiting" &&
    profile?.username &&
    m.opponent_username === profile.username &&
    m.created_by !== user.id;

  const aiSummary = (m.ai_summary as { verdict?: { finalScore?: { playerA: string; playerB: string; scoreA: number; scoreB: number } } } | null) ?? null;

  return (
    <div className="space-y-8">
      <Link
        href="/matches"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-brand"
      >
        <ArrowLeft className="size-4" /> Back to matches
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink">
              {m.match_type === "friendly" ? "Friendly" : "Dream Team"} match
            </h1>
            <MatchStatusBadge status={m.status} />
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Created {formatDate(m.created_at)} · ID {m.id.slice(0, 8)}
          </p>
        </div>
      </div>

      {/* Money summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MoneyCard icon={Wallet} label="Pot" value={formatUsdt(m.pot)} />
        <MoneyCard icon={Swords} label="Stake per player" value={formatUsdt(m.stake)} />
        <MoneyCard icon={Percent} label="Platform fee (10%)" value={formatUsdt(m.platform_fee)} />
        <MoneyCard icon={Trophy} label="Winner receives" value={formatUsdt(m.winner_payout)} green />
      </div>

      {/* Players */}
      <div className="grid gap-4 lg:grid-cols-2">
        <PlayerCard
          label="Player A (Creator)"
          username={creator?.profile?.username ?? "—"}
          stake={creator?.stake ?? m.stake}
          uploaded={creator?.has_uploaded ?? false}
          highlighted={m.winner_id === creator?.user_id}
        />
        <PlayerCard
          label="Player B (Opponent)"
          username={opponent?.profile?.username ?? m.opponent_username ?? "Waiting…"}
          stake={opponent?.stake ?? m.stake}
          uploaded={opponent?.has_uploaded ?? false}
          highlighted={m.winner_id === opponent?.user_id}
        />
      </div>

      {/* Accept CTA */}
      {isPendingOpponent && (
        <Card className="border-brand/40">
          <CardBody className="flex flex-col items-center gap-4 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <Lock className="size-6" />
            </span>
            <div>
              <p className="text-base font-semibold text-ink">
                You&apos;ve been challenged!
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
                Accept to lock your {formatUsdt(m.stake)} stake. The pot of{" "}
                {formatUsdt(m.pot)} is held in escrow until the result is
                verified.
              </p>
            </div>
            <div className="w-full max-w-xs">
              <AcceptMatchButton matchId={m.id} stake={m.stake} pot={m.pot} />
            </div>
          </CardBody>
        </Card>
      )}

      {/* Waiting for opponent */}
      {m.status === "waiting" && !isPendingOpponent && isParticipant && (
        <Card>
          <CardBody className="flex items-center gap-3 py-5">
            <Users className="size-5 shrink-0 text-ink-muted" />
            <p className="text-sm text-ink-muted">
              Waiting for <b className="text-ink">@{m.opponent_username ?? "opponent"}</b>{" "}
              to accept the match. Your {formatUsdt(m.stake)} stake is reserved.
            </p>
          </CardBody>
        </Card>
      )}

      {/* AI verdict */}
      {m.ai_result && (
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Bot className="size-4 text-brand" /> AI verdict
              </span>
            }
            subtitle={`Confidence ${m.ai_confidence ?? 0}%`}
          />
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                tone={
                  m.needs_admin_review
                    ? "red"
                    : m.ai_result === "player_a_win" || m.ai_result === "player_b_win"
                    ? "green"
                    : "yellow"
                }
              >
                {AI_RESULT_LABELS[m.ai_result]}
              </Badge>
              {m.needs_admin_review && (
                <span className="text-xs text-danger">
                  Screenshots conflicted or unclear — requires manual admin review.
                </span>
              )}
            </div>

            {aiSummary?.verdict?.finalScore && (
              <div className="rounded-xl bg-surface-2 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  AI-detected final score
                </p>
                <p className="mt-2 text-lg font-bold text-ink">
                  {aiSummary.verdict.finalScore.playerA}{" "}
                  <span className="text-brand">{aiSummary.verdict.finalScore.scoreA}</span>
                  {"  —  "}
                  <span className="text-brand">{aiSummary.verdict.finalScore.scoreB}</span>{" "}
                  {aiSummary.verdict.finalScore.playerB}
                </p>
              </div>
            )}

            {m.status === "pending_admin" && (
              <p className="flex items-center gap-2 text-sm text-warning">
                <ShieldCheck className="size-4" />
                Awaiting admin approval. Funds are released only after an admin confirms the winner.
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* Completed */}
      {m.status === "completed" && (
        <Card className="border-brand/40">
          <CardBody className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <Trophy className="size-7" />
            </span>
            <p className="text-lg font-bold text-ink">
              Match completed
            </p>
            <p className="text-sm text-ink-muted">
              {m.winner_id === user.id
                ? `Congratulations! You received ${formatUsdt(m.winner_payout)}.`
                : "The winner was approved and funds have been released."}
            </p>
          </CardBody>
        </Card>
      )}

      {/* Screenshots */}
      <Card>
        <CardHeader
          title="Screenshots"
          subtitle="Uploaded by both players for AI verification"
        />
        <CardBody className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            {participants.map((p) => {
              const shots = screenshots.filter((s) => s.user_id === p.user_id);
              return (
                <div key={p.user_id} className="rounded-2xl border border-border bg-surface-2 p-4">
                  <p className="text-xs font-semibold text-ink">
                    {p.role === "creator" ? "Player A" : "Player B"} · {p.profile?.username ?? "—"}
                  </p>
                  {shots.length === 0 ? (
                    <p className="mt-3 text-xs text-ink-faint">No screenshots uploaded yet.</p>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {shots.map((s) => (
                        <a
                          key={s.id}
                          href={s.public_url ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="group"
                        >
                          <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg border border-border bg-base-raised">
                            {s.public_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={s.public_url}
                                alt={`${s.type} screenshot`}
                                className="h-full w-full object-contain transition group-hover:scale-105"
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

          {canUpload ? (
            <div className="border-t border-border pt-6">
              <ScreenshotUploader matchId={m.id} existing={myScreenshots} canUpload={canUpload} />
            </div>
          ) : (
            !isParticipant && (
              <p className="text-xs text-ink-faint">
                You can&apos;t upload screenshots because you&apos;re not a participant in this match.
              </p>
            )
          )}
        </CardBody>
      </Card>

      {m.notes && (
        <Card>
          <CardHeader title="Match notes" />
          <CardBody>
            <p className="text-sm text-ink-muted">{m.notes}</p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

function MoneyCard({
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

function PlayerCard({
  label,
  username,
  stake,
  uploaded,
  highlighted,
}: {
  label: string;
  username: string;
  stake: number;
  uploaded: boolean;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-card ${
        highlighted ? "border-brand/50 bg-brand-soft/20" : "border-border bg-surface"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        {highlighted && <Badge tone="green">Winner</Badge>}
      </div>
      <p className="mt-2 text-lg font-bold text-ink">@{username}</p>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-ink-muted">Stake locked</span>
        <span className="font-medium text-ink">{formatUsdt(stake)}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-sm">
        <span className="text-ink-muted">Screenshots</span>
        <span className={`font-medium ${uploaded ? "text-brand" : "text-ink-faint"}`}>
          {uploaded ? "Complete" : "Pending"}
        </span>
      </div>
    </div>
  );
}
