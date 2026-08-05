import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordLedger, notify, logAdmin } from "@/lib/finance";

/**
 * PATCH /api/admin/withdrawals/[id]
 * body: { action: "approve" | "reject", note?: string }
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const action = body.action;
    const note = String(body.note ?? "").trim() || null;

    const admin = createAdminClient();
    const { data: withdrawal } = await admin
      .from("withdrawals")
      .select("*")
      .eq("id", id)
      .single();

    if (!withdrawal) {
      return NextResponse.json({ error: "Withdrawal not found." }, { status: 404 });
    }
    if (withdrawal.status !== "pending") {
      return NextResponse.json(
        { error: "Withdrawal already processed." },
        { status: 400 }
      );
    }

    if (action === "approve") {
      // Re-verify the user can still cover this withdrawal.
      const { data: balance } = await admin
        .from("balances")
        .select("available")
        .eq("user_id", withdrawal.user_id)
        .single();

      if (!balance || Number(balance.available) < withdrawal.amount) {
        return NextResponse.json(
          { error: "Insufficient balance - the user can no longer cover this withdrawal." },
          { status: 400 }
        );
      }

      // 1) Deduct from available.
      await admin.rpc("debit_balance", {
        p_user: withdrawal.user_id,
        p_amount: withdrawal.amount,
      });
      // 2) Mark approved.
      await admin
        .from("withdrawals")
        .update({ status: "approved", verified_by: user.id, admin_note: note })
        .eq("id", id);
      // 3) Ledger.
      await recordLedger({
        user_id: withdrawal.user_id,
        type: "withdrawal",
        amount: -withdrawal.amount,
        reference: `Withdrawal ${id.slice(0, 8)}`,
        metadata: { withdrawalId: id, wallet: withdrawal.wallet_address },
      });
      // 4) Notify + audit.
      await notify(
        withdrawal.user_id,
        "withdrawal_approved",
        "Withdrawal approved",
        `${withdrawal.amount} USDT is on its way to your wallet.`
      );
      await logAdmin(user.id, "approve_withdrawal", "withdrawal", id, {
        amount: withdrawal.amount,
        note,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "reject") {
      await admin
        .from("withdrawals")
        .update({ status: "rejected", verified_by: user.id, admin_note: note })
        .eq("id", id);
      await notify(
        withdrawal.user_id,
        "withdrawal_rejected",
        "Withdrawal rejected",
        note ?? "Your withdrawal request was rejected."
      );
      await logAdmin(user.id, "reject_withdrawal", "withdrawal", id, { note });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Forbidden";
    if (message === "Admin access required") {
      return NextResponse.json({ error: message }, { status: 403 });
    }
    if (message === "Not authenticated") {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error("[admin/withdrawals] failed", err);
    return NextResponse.json({ error: "Action failed." }, { status: 500 });
  }
}
