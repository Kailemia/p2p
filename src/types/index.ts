/**
 * Shared domain types for P2PGAMER.
 * Mirrors the Supabase schema (see supabase/migrations/0001_init.sql).
 */

export type MatchStatus =
  | "waiting"
  | "accepted"
  | "in_progress"
  | "waiting_screenshots"
  | "ai_reviewing"
  | "pending_admin"
  | "completed"
  | "cancelled"
  | "disputed";

export type DepositStatus = "pending" | "approved" | "rejected";
export type WithdrawalStatus = "pending" | "approved" | "rejected";
export type MatchType = "friendly" | "dream_team";
export type ScreenshotType = "result" | "stats";
export type ParticipantRole = "creator" | "opponent";

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "stake_reserved"
  | "stake_released"
  | "escrow_created"
  | "escrow_released"
  | "platform_fee"
  | "refund"
  | "adjustment";

export type AIResult =
  | "player_a_win"
  | "player_b_win"
  | "draw"
  | "conflict"
  | "unclear";

// --------------------------- Row types -------------------------------------

export interface Profile {
  id: string;
  username: string;
  email: string;
  usdt_wallet: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface Balance {
  user_id: string;
  available: number;
  reserved: number;
  updated_at: string;
}

export interface Deposit {
  id: string;
  user_id: string;
  amount: number;
  tx_hash: string;
  network: string;
  asset: string;
  status: DepositStatus;
  admin_note: string | null;
  verified_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  wallet_address: string;
  network: string;
  asset: string;
  status: WithdrawalStatus;
  admin_note: string | null;
  verified_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  status: MatchStatus;
  match_type: MatchType;
  stake: number;
  pot: number;
  platform_fee: number;
  winner_payout: number;
  notes: string | null;
  opponent_username: string | null;
  created_by: string;
  winner_id: string | null;
  ai_result: AIResult | null;
  ai_confidence: number | null;
  ai_summary: Record<string, unknown> | null;
  needs_admin_review: boolean;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface MatchParticipant {
  match_id: string;
  user_id: string;
  role: ParticipantRole;
  stake: number;
  has_uploaded: boolean;
  joined_at: string;
}

export interface Screenshot {
  id: string;
  match_id: string;
  user_id: string;
  type: ScreenshotType;
  storage_path: string;
  public_url: string | null;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string | null;
  match_id: string | null;
  type: TransactionType;
  amount: number;
  balance_after: number | null;
  reference: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
}

export interface AdminLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

// --------------------------- Composite types --------------------------------

/** A match enriched with participant + profile info for display. */
export interface MatchWithDetails extends Match {
  participants?: Array<
    MatchParticipant & { profile: Pick<Profile, "id" | "username"> | null }
  >;
  creator?: Pick<Profile, "id" | "username"> | null;
  screenshots?: Screenshot[];
  winner?: Pick<Profile, "id" | "username"> | null;
}

/** Structured output of the AI screenshot analysis. */
export interface AIAnalysis {
  playerA: string;
  playerB: string;
  scoreA: number;
  scoreB: number;
  winner: "player_a" | "player_b" | "draw" | "unknown";
  matchFinished: boolean;
  confidence: number; // 0..100
  notes?: string;
}

// --------------------------- Constants -------------------------------------

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  waiting: "Waiting",
  accepted: "Accepted",
  in_progress: "In Progress",
  waiting_screenshots: "Waiting For Screenshots",
  ai_reviewing: "AI Reviewing",
  pending_admin: "Pending Admin Approval",
  completed: "Completed",
  cancelled: "Cancelled",
  disputed: "Disputed",
};

export const AI_RESULT_LABELS: Record<AIResult, string> = {
  player_a_win: "Player A Wins",
  player_b_win: "Player B Wins",
  draw: "Draw",
  conflict: "Screenshots Conflict",
  unclear: "Unclear",
};
