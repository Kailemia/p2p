/**
 * Finance helpers: immutable ledger entries, notifications, admin logs.
 * All writes go through the service-role client (server only).
 */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TransactionType } from "@/types";

export interface LedgerEntry {
  user_id: string | null;
  match_id?: string | null;
  type: TransactionType;
  amount: number;
  balance_after?: number | null;
  reference?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Record a permanent, immutable ledger entry.
 * Ledger rows are never updated or deleted - only appended.
 */
export async function recordLedger(entry: LedgerEntry): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("transactions").insert({
    user_id: entry.user_id,
    match_id: entry.match_id ?? null,
    type: entry.type,
    amount: entry.amount,
    balance_after: entry.balance_after ?? null,
    reference: entry.reference ?? null,
    metadata: entry.metadata ?? null,
  });
  if (error) {
    // Never throw for ledger write failures in non-critical paths,
    // but always log so it can be reconciled.
    console.error("[ledger] failed to record:", entry.type, error.message);
  }
}

/** Create a notification row for a user. */
export async function notify(
  userId: string,
  type: string,
  title: string,
  body?: string,
  link?: string
): Promise<void> {
  const admin = createAdminClient();
  await admin.from("notifications").insert({
    user_id: userId,
    type,
    title,
    body: body ?? null,
    link: link ?? null,
  });
}

/** Append a row to the admin audit log. */
export async function logAdmin(
  adminId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const admin = createAdminClient();
  await admin.from("admin_logs").insert({
    admin_id: adminId,
    action,
    target_type: targetType ?? null,
    target_id: targetId ?? null,
    metadata: metadata ?? null,
  });
}
