import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidAmount, isValidBep20Address } from "@/lib/utils/validators";
import { SUPPORTED_ASSET, SUPPORTED_NETWORK } from "@/lib/config";

/**
 * POST /api/withdrawals
 * Creates a withdrawal request. Balance is checked now, but the actual
 * deduction happens at admin approval time (which re-verifies funds).
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json().catch(() => ({}));

    const amount = Number(body.amount);
    const walletAddress = String(body.wallet_address ?? "").trim();

    if (!isValidAmount(amount)) {
      return NextResponse.json({ error: "Invalid amount." }, { status: 400 });
    }
    if (!isValidBep20Address(walletAddress)) {
      return NextResponse.json(
        { error: "Invalid BEP20 wallet address." },
        { status: 400 }
      );
    }

    // Verify funds now (server-side, bypasses RLS).
    const admin = createAdminClient();
    const { data: balance } = await admin
      .from("balances")
      .select("available")
      .eq("user_id", user.id)
      .single();

    if (!balance || Number(balance.available) < amount) {
      return NextResponse.json(
        { error: "Insufficient balance." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("withdrawals")
      .insert({
        user_id: user.id,
        amount,
        wallet_address: walletAddress,
        network: SUPPORTED_NETWORK,
        asset: SUPPORTED_ASSET,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to submit withdrawal." },
        { status: 500 }
      );
    }

    return NextResponse.json({ withdrawal: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
