import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  adminApproveWinner,
  adminCancelMatch,
  adminRejectResult,
  adminRequestNewScreenshots,
  EscrowError,
} from "@/lib/escrow/engine";
import type { Profile } from "@/types";

/**
 * POST /api/admin/matches/[id]/decision
 * body: {
 *   action: "approve_winner" | "reject" | "request_screenshots" | "cancel",
 *   winnerId?: string,
 *   note?: string
 * }
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { profile } = await requireAdmin();
    const body = await request.json().catch(() => ({}));
    const action = String(body.action ?? "");
    const winnerId = body.winnerId ? String(body.winnerId) : undefined;
    const note = String(body.note ?? "").trim() || undefined;

    const admin = createAdminClient();
    const { data: match } = await admin
      .from("matches")
      .select("id, status")
      .eq("id", id)
      .single();
    if (!match) {
      return NextResponse.json({ error: "Match not found." }, { status: 404 });
    }

    switch (action) {
      case "approve_winner": {
        if (!winnerId) {
          return NextResponse.json(
            { error: "Winner is required to approve." },
            { status: 400 }
          );
        }
        await adminApproveWinner(id, profile as Profile, winnerId);
        return NextResponse.json({ ok: true });
      }
      case "reject": {
        await adminRejectResult(id, profile as Profile, note);
        return NextResponse.json({ ok: true });
      }
      case "request_screenshots": {
        await adminRequestNewScreenshots(id, profile as Profile, note);
        return NextResponse.json({ ok: true });
      }
      case "cancel": {
        await adminCancelMatch(id, profile as Profile, note);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }
  } catch (err) {
    if (err instanceof EscrowError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Forbidden";
    if (message === "Admin access required") {
      return NextResponse.json({ error: message }, { status: 403 });
    }
    if (message === "Not authenticated") {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error("[admin/matches/decision] failed", err);
    return NextResponse.json({ error: "Action failed." }, { status: 500 });
  }
}
