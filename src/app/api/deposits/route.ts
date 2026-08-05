import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { isValidAmount, isValidTxHash } from "@/lib/utils/validators";
import { SUPPORTED_ASSET, SUPPORTED_NETWORK } from "@/lib/config";

/**
 * POST /api/deposits
 * Creates a deposit record awaiting admin verification.
 * No automatic blockchain verification in v1.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json().catch(() => ({}));

    const amount = Number(body.amount);
    const txHash = String(body.tx_hash ?? "").trim();

    if (!isValidAmount(amount)) {
      return NextResponse.json({ error: "Invalid amount." }, { status: 400 });
    }
    if (!isValidTxHash(txHash)) {
      return NextResponse.json(
        { error: "Invalid transaction hash." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("deposits")
      .insert({
        user_id: user.id,
        amount,
        tx_hash: txHash,
        network: SUPPORTED_NETWORK,
        asset: SUPPORTED_ASSET,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to submit deposit." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deposit: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
