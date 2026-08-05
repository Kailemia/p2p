/**
 * Escrow engine - the ONLY place financial match logic lives.
 *
 * Money invariants:
 *  - Every stake is moved via atomic RPC functions (reserve/release/consume/credit).
 *  - Every financial action writes an immutable ledger row (src/lib/finance.ts).
 *  - Nothing is paid out without explicit admin approval.
 *
 * Fee model:
 *  pot = stake * 2
 *  platform_fee = pot * PLATFORM_FEE_RATE   (10%)
 *  winner_payout = pot - platform_fee
 */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLATFORM_FEE_RATE } from "@/lib/config";
import { recordLedger, notify, logAdmin } from "@/lib/finance";
import { analyzeScreenshots } from "@/lib/ai/vision";
import type { AIAnalysis, Match, Profile } from "@/types";

/** Round to 6 decimals to avoid floating-point drift on money. */
export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 1_000_000) / 1_000_000;
}

export class EscrowError extends Error {
  constructor(
    message: string,
    public code = "ESCROW_ERROR"
  ) {
    super(message);
  }
}

export interface CreateMatchInput {
  stake: number;
  opponentUsername: string;
  matchType: "friendly" | "dream_team";
  notes?: string;
}

// ---------------------------------------------------------------------------
// Creating a match (creator's stake is reserved immediately)
// ---------------------------------------------------------------------------
export async function createMatch(user: Profile, input: CreateMatchInput) {
  const admin = createAdminClient();
  const opponentUsername = input.opponentUsername.trim();

  if (!Number.isFinite(input.stake) || input.stake <= 0) {
    throw new EscrowError("Stake must be a positive amount.", "INVALID_STAKE");
  }
  if (!opponentUsername) {
    throw new EscrowError("Opponent username is required.", "NO_OPPONENT");
  }
  const stake = roundMoney(input.stake);

  // Opponent must exist and be someone else.
  const { data: opponent } = await admin
    .from("profiles")
    .select("id, username")
    .eq("username", opponentUsername)
    .maybeSingle();

  if (!opponent) throw new EscrowError("Opponent not found.", "OPPONENT_NOT_FOUND");
  if (opponent.id === user.id) throw new EscrowError("You cannot challenge yourself.", "SELF_CHALLENGE");

  // Atomically reserve the creator's stake (throws INSUFFICIENT_BALANCE).
  const { error: reserveErr } = await admin.rpc("reserve_stake", {
    p_user: user.id,
    p_amount: stake,
  });
  if (reserveErr) {
    if (String(reserveErr.message).includes("INSUFFICIENT_BALANCE")) {
      throw new EscrowError("Insufficient balance for this stake.", "INSUFFICIENT_BALANCE");
    }
    throw new EscrowError("Could not reserve stake.", "RESERVE_FAILED");
  }

  const pot = roundMoney(stake * 2);
  const fee = roundMoney(pot * PLATFORM_FEE_RATE);
  const payout = roundMoney(pot - fee);

  const { data: match, error: matchErr } = await admin
    .from("matches")
    .insert({
      created_by: user.id,
      match_type: input.matchType,
      stake,
      pot,
      platform_fee: fee,
      winner_payout: payout,
      notes: input.notes?.trim() || null,
      opponent_username: opponentUsername,
      status: "waiting",
    })
    .select()
    .single();

  if (matchErr || !match) {
    // Roll the reservation back.
    await admin.rpc("release_stake", { p_user: user.id, p_amount: stake });
    throw new EscrowError("Failed to create the match.", "CREATE_FAILED");
  }

  await admin.from("match_participants").insert({
    match_id: match.id,
    user_id: user.id,
    role: "creator",
    stake,
  });

  await recordLedger({
    user_id: user.id,
    match_id: match.id,
    type: "stake_reserved",
    amount: stake,
    reference: `Stake reserved for match ${match.id.slice(0, 8)}`,
    metadata: { matchId: match.id },
  });
  await recordLedger({
    user_id: user.id,
    match_id: match.id,
    type: "escrow_created",
    amount: pot,
    reference: `Escrow created for match ${match.id.slice(0, 8)}`,
    metadata: { matchId: match.id, pot, fee, payout },
  });

  await notify(
    opponent.id,
    "match_invite",
    "New match invitation",
    `${user.username} challenged you to a ${input.matchType} match for ${stake} USDT.`,
    `/matches/${match.id}`
  );

  return match as Match;
}

// ---------------------------------------------------------------------------
// Accepting a match (opponent's stake is reserved atomically)
// ---------------------------------------------------------------------------
export async function acceptMatch(user: Profile, matchId: string) {
  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match) throw new EscrowError("Match not found.", "NOT_FOUND");
  if (match.status !== "waiting") throw new EscrowError("This match is no longer open.", "NOT_OPEN");
  if (match.created_by === user.id) throw new EscrowError("You created this match.", "OWN_MATCH");
  if (match.opponent_username !== user.username) {
    throw new EscrowError("This invitation is for another player.", "NOT_YOUR_INVITE");
  }

  const stake = roundMoney(match.stake);

  // Reserve opponent stake. If the match got taken concurrently, release + error.
  const { error: reserveErr } = await admin.rpc("reserve_stake", {
    p_user: user.id,
    p_amount: stake,
  });
  if (reserveErr) {
    throw new EscrowError(
      String(reserveErr.message).includes("INSUFFICIENT_BALANCE")
        ? "Insufficient balance for this stake."
        : "Could not reserve stake.",
      "INSUFFICIENT_BALANCE"
    );
  }

  // Atomic claim: only one opponent can transition waiting -> accepted.
  const { data: claimed, error: claimErr } = await admin
    .from("matches")
    .update({ status: "accepted" })
    .eq("id", matchId)
    .eq("status", "waiting")
    .select("id")
    .maybeSingle();

  if (claimErr || !claimed) {
    await admin.rpc("release_stake", { p_user: user.id, p_amount: stake });
    throw new EscrowError("This match was just taken by someone else.", "TAKEN");
  }

  const { error: partErr } = await admin.from("match_participants").insert({
    match_id: matchId,
    user_id: user.id,
    role: "opponent",
    stake,
  });
  if (partErr) {
    // Extremely unlikely; rollback.
    await admin.rpc("release_stake", { p_user: user.id, p_amount: stake });
    await admin.from("matches").update({ status: "waiting" }).eq("id", matchId);
    throw new EscrowError("Failed to join the match.", "JOIN_FAILED");
  }

  await recordLedger({
    user_id: user.id,
    match_id: matchId,
    type: "stake_reserved",
    amount: stake,
    reference: `Stake reserved for match ${matchId.slice(0, 8)}`,
    metadata: { matchId },
  });

  await notify(
    match.created_by,
    "match_accepted",
    "Match accepted",
    `${user.username} accepted your match. The ${stake} USDT stake is now locked.`,
    `/matches/${matchId}`
  );

  return match as Match;
}

// ---------------------------------------------------------------------------
// Screenshot flow
// ---------------------------------------------------------------------------

/**
 * After a screenshot is inserted, recompute upload state and advance the
 * match state machine:
 *   accepted -> in_progress (first upload)
 *   -> waiting_screenshots (both started, not finished)
 *   -> ai_reviewing -> pending_admin (both fully uploaded)
 */
export async function advanceAfterUpload(matchId: string) {
  const admin = createAdminClient();
  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match || match.status === "completed" || match.status === "cancelled" || match.status === "disputed") {
    return;
  }

  const { data: participants } = await admin
    .from("match_participants")
    .select("user_id, has_uploaded")
    .eq("match_id", matchId);

  const { data: screenshots } = await admin
    .from("screenshots")
    .select("user_id, type")
    .eq("match_id", matchId);

  const uploads = new Map<string, Set<string>>();
  for (const s of screenshots ?? []) {
    if (!uploads.has(s.user_id)) uploads.set(s.user_id, new Set());
    uploads.get(s.user_id)!.add(s.type);
  }

  const REQUIRED_TYPES = 2; // result + stats
  const finishedCount = (participants ?? []).filter(
    (p) => (uploads.get(p.user_id)?.size ?? 0) >= REQUIRED_TYPES
  ).length;

  // Sync participant flags.
  for (const p of participants ?? []) {
    const done = (uploads.get(p.user_id)?.size ?? 0) >= REQUIRED_TYPES;
    if (p.has_uploaded !== done) {
      await admin
        .from("match_participants")
        .update({ has_uploaded: done })
        .eq("match_id", matchId)
        .eq("user_id", p.user_id);
    }
  }

  // Both fully uploaded -> run AI review.
  if (finishedCount >= 2) {
    await runAIReview(matchId);
    return;
  }

  const totalParticipants = participants?.length ?? 0;
  const anyoneUploaded = uploads.size > 0;

  if (totalParticipants === 2 && anyoneUploaded) {
    const bothStarted = (participants ?? []).every((p) => uploads.has(p.user_id));
    const next =
      match.status === "accepted" || match.status === "waiting"
        ? bothStarted
          ? "waiting_screenshots"
          : "in_progress"
        : match.status;
    if (next !== match.status) {
      await admin.from("matches").update({ status: next }).eq("id", matchId);
    }
  }
}

// ---------------------------------------------------------------------------
// AI review
// ---------------------------------------------------------------------------

interface PerPlayerAnalysis {
  userId: string;
  username: string;
  analysis: AIAnalysis;
}

/**
 * Runs the AI over each participant's screenshots, compares the results and
 * stores a verdict on the match. Always leaves the match in `pending_admin`
 * so a human can confirm before money moves.
 */
export async function runAIReview(matchId: string) {
  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match) return;

  const { data: participants } = await admin
    .from("match_participants")
    .select("user_id, role")
    .eq("match_id", matchId);
  if (!participants || participants.length !== 2) return;

  await admin.from("matches").update({ status: "ai_reviewing" }).eq("id", matchId);

  const perPlayer: PerPlayerAnalysis[] = [];

  for (const p of participants) {
    const { data: profile } = await admin
      .from("profiles")
      .select("username")
      .eq("id", p.user_id)
      .single();

    const { data: shots } = await admin
      .from("screenshots")
      .select("public_url")
      .eq("match_id", matchId)
      .eq("user_id", p.user_id);

    const urls = (shots ?? [])
      .map((s) => s.public_url)
      .filter((u): u is string => Boolean(u));

    if (urls.length === 0) continue;

    try {
      const analysis = await analyzeScreenshots(urls);
      perPlayer.push({
        userId: p.user_id,
        username: profile?.username ?? "player",
        analysis,
      });
    } catch (err) {
      console.error("[ai-review] analysis failed for", p.user_id, err);
    }
  }

  const verdict = compareAnalyses(perPlayer, match.created_by);

  const needsReview = verdict.result === "conflict" || verdict.result === "unclear";

  const { error } = await admin
    .from("matches")
    .update({
      status: "pending_admin",
      ai_result: verdict.result,
      ai_confidence: verdict.confidence,
      ai_summary: {
        perPlayer,
        verdict,
      },
      needs_admin_review: needsReview,
      winner_id: verdict.winnerUserId ?? null,
    })
    .eq("id", matchId);

  if (error) {
    console.error("[ai-review] failed to save verdict", error);
  }

  await notify(
    match.created_by,
    "ai_reviewed",
    "Screenshots analyzed",
    `The AI finished reviewing your match screenshots. Awaiting admin approval.`,
    `/matches/${matchId}`
  );
}

interface Verdict {
  result: "player_a_win" | "player_b_win" | "draw" | "conflict" | "unclear";
  confidence: number;
  winnerUserId: string | null;
  finalScore: { playerA: string; playerB: string; scoreA: number; scoreB: number } | null;
}

/**
 * Compare the two players' AI analyses.
 * - If both report the same absolute score -> winner is decided (player with more goals).
 * - If the scores disagree -> conflict.
 */
function compareAnalyses(
  perPlayer: PerPlayerAnalysis[],
  creatorId: string
): Verdict {
  const none: Verdict = { result: "unclear", confidence: 0, winnerUserId: null, finalScore: null };

  if (perPlayer.length === 0) return none;
  if (perPlayer.length === 1) {
    // Only one screenshot set readable - can't cross-verify.
    return { ...none, result: "unclear", confidence: 30 };
  }

  const [first, second] = perPlayer;

  const scoresOf = (a: AIAnalysis): Record<string, number> => {
    const map: Record<string, number> = {};
    if (a.playerA) map[a.playerA.toLowerCase()] = a.scoreA;
    if (a.playerB) map[a.playerB.toLowerCase()] = a.scoreB;
    return map;
  };

  const m1 = scoresOf(first.analysis);
  const m2 = scoresOf(second.analysis);
  const names = new Set([...Object.keys(m1), ...Object.keys(m2)]);

  if (names.size < 2) {
    return { ...none, result: "unclear", confidence: 30 };
  }

  // Check agreement on each player's goal count.
  const finalScores: Record<string, number> = {};
  let agreed = true;
  for (const n of names) {
    const g1 = m1[n];
    const g2 = m2[n];
    if (g1 !== undefined && g2 !== undefined && g1 !== g2) agreed = false;
    finalScores[n] = g1 ?? g2 ?? 0;
  }

  const avgConfidence = roundMoney(
    (first.analysis.confidence + second.analysis.confidence) / 2
  );

  if (!agreed) {
    return { ...none, result: "conflict", confidence: avgConfidence };
  }

  const entries = Object.entries(finalScores);
  const [nameA, goalsA] = entries[0];
  const [nameB, goalsB] = entries[1];

  if (goalsA === goalsB) {
    return { ...none, result: "draw", confidence: avgConfidence, finalScore: { playerA: nameA, playerB: nameB, scoreA: goalsA, scoreB: goalsB } };
  }

  const winnerName = goalsA > goalsB ? nameA : nameB;
  const winnerEntry = perPlayer.find(
    (p) => p.username.toLowerCase() === winnerName.toLowerCase()
  );

  if (!winnerEntry) {
    return { ...none, result: "unclear", confidence: avgConfidence };
  }

  const result = winnerEntry.userId === creatorId ? "player_a_win" : "player_b_win";

  return {
    result,
    confidence: avgConfidence,
    winnerUserId: winnerEntry.userId,
    finalScore: { playerA: nameA, playerB: nameB, scoreA: goalsA, scoreB: goalsB },
  };
}

// ---------------------------------------------------------------------------
// Admin settlement
// ---------------------------------------------------------------------------

/**
 * Settle a match after admin approval. Winner receives `winner_payout`,
 * platform keeps the fee. Both reserved stakes are consumed.
 */
export async function adminApproveWinner(
  matchId: string,
  adminProfile: Profile,
  winnerUserId: string
) {
  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match) throw new EscrowError("Match not found.", "NOT_FOUND");
  if (match.status !== "pending_admin" && match.status !== "disputed") {
    throw new EscrowError("Match is not awaiting admin approval.", "BAD_STATE");
  }

  const { data: participants } = await admin
    .from("match_participants")
    .select("user_id, role, stake")
    .eq("match_id", matchId);
  if (!participants || participants.length !== 2) {
    throw new EscrowError("Match does not have two participants.", "BAD_PARTICIPANTS");
  }

  const winner = participants.find((p) => p.user_id === winnerUserId);
  const loser = participants.find((p) => p.user_id !== winnerUserId);
  if (!winner || !loser) throw new EscrowError("Winner must be a participant.", "BAD_WINNER");

  const stake = roundMoney(match.stake);
  const fee = roundMoney(match.platform_fee);
  const payout = roundMoney(match.winner_payout);

  // 1) Consume both reserved stakes (money leaves escrow).
  await admin.rpc("consume_reserved", { p_user: winner.user_id, p_amount: stake });
  await admin.rpc("consume_reserved", { p_user: loser.user_id, p_amount: stake });

  // 2) Credit the winner their share of the pot.
  await admin.rpc("credit_balance", { p_user: winner.user_id, p_amount: payout });

  // 3) Mark completed.
  const { error: updErr } = await admin
    .from("matches")
    .update({ status: "completed", winner_id: winnerUserId, completed_at: new Date().toISOString() })
    .eq("id", matchId);
  if (updErr) throw new EscrowError("Failed to settle match.", "SETTLE_FAILED");

  // 4) Immutable ledger.
  await recordLedger({
    user_id: winner.user_id,
    match_id: matchId,
    type: "escrow_released",
    amount: payout,
    reference: `Winner payout for match ${matchId.slice(0, 8)}`,
    metadata: { matchId, role: winner.role },
  });
  await recordLedger({
    user_id: loser.user_id,
    match_id: matchId,
    type: "escrow_released",
    amount: -stake,
    reference: `Stake lost for match ${matchId.slice(0, 8)}`,
    metadata: { matchId, role: loser.role },
  });
  await recordLedger({
    user_id: null,
    match_id: matchId,
    type: "platform_fee",
    amount: fee,
    reference: `Platform fee for match ${matchId.slice(0, 8)}`,
    metadata: { matchId },
  });

  // 5) Notifications.
  await notify(
    winner.user_id,
    "winner_approved",
    "You won!",
    `Your match was settled. ${payout} USDT has been credited to your balance.`,
    `/matches/${matchId}`
  );
  await notify(
    loser.user_id,
    "match_settled",
    "Match settled",
    `Your match was settled. Better luck next time!`,
    `/matches/${matchId}`
  );

  await logAdmin(adminProfile.id, "approve_winner", "match", matchId, {
    winnerUserId,
    payout,
    fee,
  });

  return match as Match;
}

/**
 * Cancel a match and refund BOTH stakes (admin action).
 */
export async function adminCancelMatch(matchId: string, adminProfile: Profile, reason?: string) {
  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match) throw new EscrowError("Match not found.", "NOT_FOUND");
  if (match.status === "completed" || match.status === "cancelled") {
    throw new EscrowError("Match already settled.", "BAD_STATE");
  }

  const { data: participants } = await admin
    .from("match_participants")
    .select("user_id, stake")
    .eq("match_id", matchId);

  // Refund every staked participant.
  for (const p of participants ?? []) {
    await admin.rpc("release_stake", { p_user: p.user_id, p_amount: p.stake });
    await recordLedger({
      user_id: p.user_id,
      match_id: matchId,
      type: "refund",
      amount: p.stake,
      reference: `Refund for cancelled match ${matchId.slice(0, 8)}`,
      metadata: { matchId, reason: reason ?? null },
    });
    await notify(
      p.user_id,
      "match_cancelled",
      "Match cancelled",
      `Your match was cancelled${reason ? `: ${reason}` : ""}. Your ${p.stake} USDT stake has been refunded.`,
      `/matches/${matchId}`
    );
  }

  await admin
    .from("matches")
    .update({ status: "cancelled", completed_at: new Date().toISOString() })
    .eq("id", matchId);

  await logAdmin(adminProfile.id, "cancel_match", "match", matchId, { reason: reason ?? null });
}

/**
 * Reject the AI verdict / request new screenshots.
 * Deletes uploaded screenshots, resets flags and moves the match back to
 * `in_progress` so both players can re-upload.
 */
export async function adminRequestNewScreenshots(matchId: string, adminProfile: Profile, note?: string) {
  const admin = createAdminClient();

  const { data: match } = await admin
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .single();
  if (!match) throw new EscrowError("Match not found.", "NOT_FOUND");

  // Remove storage objects + screenshot rows.
  const { data: shots } = await admin
    .from("screenshots")
    .select("id, storage_path, user_id")
    .eq("match_id", matchId);
  for (const s of shots ?? []) {
    await admin.storage.from("screenshots").remove([s.storage_path]);
  }
  await admin.from("screenshots").delete().eq("match_id", matchId);
  await admin
    .from("match_participants")
    .update({ has_uploaded: false })
    .eq("match_id", matchId);

  await admin
    .from("matches")
    .update({
      status: "in_progress",
      ai_result: null,
      ai_confidence: null,
      ai_summary: null,
      needs_admin_review: false,
      winner_id: null,
    })
    .eq("id", matchId);

  for (const p of match.created_by ? [match.created_by] : []) {
    await notify(
  // Notify both participants that new screenshots are required.
  const { data: participants } = await admin
    .from("match_participants")
    .select("user_id")
    .eq("match_id", matchId);
  for (const p of participants ?? []) {
    await notify(
      p.user_idNew screenshots requested",
      note ?? "The admin requested new screenshots for your match.",
      `/matches/${matchId}`
    );
  }

  await logAdmin(adminProfile.id, "request_new_screenshots", "match", matchId, { note: note ?? null });
}

/**
 * Reject the AI result and mark the match as disputed so the admin can
 * manually decide later (or override the winner).
 */
export async function adminRejectResult(matchId: string, adminProfile: Profile, note?: string) {
  const admin = createAdminClient();
  await admin
    .from("matches")
    .update({ status: "disputed", needs_admin_review: true })
    .eq("id", matchId);
  await logAdmin(adminProfile.id, "reject_result", "match", matchId, { note: note ?? null });
}
