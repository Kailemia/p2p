import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMatch, EscrowError } from "@/lib/escrow/engine";
import { isValidAmount } from "@/lib/utils/validators";
import type { Profile } from "@/types";

/**
 * POST /api/matches
 * Creates a match and reserves the creator's stake.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json().catch(() => ({}));

    const stake = Number(body.stake);
    const opponentUsername = String(body.opponentUsername ?? "").trim();
    const matchType = body.matchType === "dream_team" ? "dream_team" : "friendly";
    const notes = String(body.notes ?? "").trim() || undefined;

    if (!isValidAmount(stake)) {
      return NextResponse.json({ error: "Invalid stake amount." }, { status: 400 });
    }
    if (!opponentUsername) {
      return NextResponse.json(
        { error: "Opponent username is required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (!profile) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const match = await createMatch(profile as Profile, {
      stake,
      opponentUsername,
      matchType,
      notes,
    });

    return NextResponse.json({ match }, { status: 201 });
  } catch (err) {
    if (err instanceof EscrowError) {
      const status = err.code === "INSUFFICIENT_BALANCE" ? 400 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    const message = err instanceof Error ? err.message : "Unauthorized";
    if (message === "Not authenticated") {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error("[api/matches] create failed", err);
    return NextResponse.json({ error: "Failed to create match." }, { status: 500 });
  }
}
