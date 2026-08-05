import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { acceptMatch, EscrowError } from "@/lib/escrow/engine";
import type { Profile } from "@/types";

/**
 * POST /api/matches/[id]/accept
 * Accepts a challenge - reserves the opponent's stake.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireUser();

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (!profile) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const match = await acceptMatch(profile as Profile, id);
    return NextResponse.json({ match }, { status: 200 });
  } catch (err) {
    if (err instanceof EscrowError) {
      const status = err.code === "NOT_FOUND" ? 404 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    const message = err instanceof Error ? err.message : "Unauthorized";
    if (message === "Not authenticated") {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error("[api/matches/accept] failed", err);
    return NextResponse.json({ error: "Failed to accept match." }, { status: 500 });
  }
}
