import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordLedger, notify, logAdmin } from "@/lib/finance";

/**
 * PATCH /api/admin/deposits/[id]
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
    const { data: deposit } = await admin
      .from("deposits")
      .select("*")
      .eq("id", id)
      .single();

    if (!deposit) {
      return NextResponse.json({ error: "Deposit not found." }, { status: 404 });
    }
    if (deposit.status !== "pending") {
      return NextResponse.json(
        { error: "Deposit already processed." },
        { status: 400 }
      );
    }

    if (action === "approve") {
      // 1) Credit the user's available balance.
      await admin.rpc("credit_balance", {
        p_user: deposit.user_id,
        p_amount: deposit.amount,
      });
      // 2) Mark approved.
      await admin
        .from("deposits")
        .update({ status: "approved", verified_by: user.id, admin_note: note })
        .eq("id", id);
      // 3) Immutable ledger.
      await recordLedger({
        user_id: deposit.user_id,
        type: "deposit",
        amount: deposit.amount,
        reference: `Deposit ${id.slice(0, 8)}`,
        metadata: { depositId: id, txHash: deposit.tx_hash, network: deposit.network },
      });
      // 4) Notify + audit.
      await notify(
        deposit.user_id,
        "deposit_approved",
        "Deposit approved",
        `${deposit.amount} USDT has been added to your balance.`
      );
      await logAdmin(user.id, "approve_deposit", "deposit", id, {
        amount: deposit.amount,
        note,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "reject") {
      await admin
        .from("deposits")
        .update({ status: "rejected", verified_by: user.id, admin_note: note })
        .eq("id", id);
      await notify(
        deposit.user_id,
        "deposit_rejected",
        "Deposit rejected",
        note ?? "Your deposit could not be verified."
      );
      await logAdmin(user.id, "reject_deposit", "deposit", id, { note });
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
    console.error("[admin/deposits] failed", err);
    return NextResponse.json({ error: "Action failed." }, { status: 500 });
  }
}
