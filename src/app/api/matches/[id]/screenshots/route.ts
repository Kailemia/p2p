import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { advanceAfterUpload } from "@/lib/escrow/engine";
import { validateImage } from "@/lib/utils/validators";
import { SCREENSHOT_BUCKET } from "@/lib/config";
import type { ScreenshotType } from "@/types";

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * POST /api/matches/[id]/screenshots
 * Uploads a screenshot (multipart: file + type[result|stats]) for a participant.
 * Also advances the match state machine and may trigger the AI review.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireUser();
    const admin = createAdminClient();

    // Must be a participant.
    const { data: participant } = await admin
      .from("match_participants")
      .select("user_id")
      .eq("match_id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!participant) {
      return NextResponse.json(
        { error: "You are not a participant in this match." },
        { status: 403 }
      );
    }

    // Match must be in an uploadable state.
    const { data: match } = await admin
      .from("matches")
      .select("status")
      .eq("id", id)
      .single();
    if (!match) {
      return NextResponse.json({ error: "Match not found." }, { status: 404 });
    }
    if (["completed", "cancelled", "pending_admin", "ai_reviewing"].includes(match.status)) {
      return NextResponse.json(
        { error: "Screenshots can no longer be uploaded for this match." },
        { status: 400 }
      );
    }

    const form = await request.formData();
    const file = form.get("file");
    const type = String(form.get("type") ?? "");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (type !== "result" && type !== "stats") {
      return NextResponse.json(
        { error: "Screenshot type must be 'result' or 'stats'." },
        { status: 400 }
      );
    }

    const imgCheck = validateImage(file);
    if (!imgCheck.ok) {
      return NextResponse.json({ error: imgCheck.error }, { status: 400 });
    }

    const ext = EXT_BY_TYPE[file.type] ?? "png";

    // If re-uploading the same (match, user, type), drop the old object first.
    const { data: existing } = await admin
      .from("screenshots")
      .select("storage_path")
      .eq("match_id", id)
      .eq("user_id", user.id)
      .eq("type", type)
      .maybeSingle();
    if (existing?.storage_path) {
      await admin.storage.from(SCREENSHOT_BUCKET).remove([existing.storage_path]);
    }

    // Upload new image to storage.
    const storagePath = `${id}/${user.id}/${type}-${Date.now()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await admin.storage
      .from(SCREENSHOT_BUCKET)
      .upload(storagePath, bytes, { contentType: file.type, upsert: false });
    if (uploadErr) {
      console.error("[screenshots] storage upload failed", uploadErr);
      return NextResponse.json(
        { error: "Failed to upload image." },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = admin.storage
      .from(SCREENSHOT_BUCKET)
      .getPublicUrl(storagePath);

    // Record the screenshot row (upsert per match/user/type).
    const { error: insertErr } = await admin.from("screenshots").upsert(
      {
        match_id: id,
        user_id: user.id,
        type: type as ScreenshotType,
        storage_path: storagePath,
        public_url: publicUrlData.publicUrl,
      },
      { onConflict: "match_id,user_id,type" }
    );
    if (insertErr) {
      console.error("[screenshots] row insert failed", insertErr);
      return NextResponse.json(
        { error: "Failed to record screenshot." },
        { status: 500 }
      );
    }

    // Advance the match state machine (may trigger AI review).
    await advanceAfterUpload(id);

    return NextResponse.json(
      { ok: true, publicUrl: publicUrlData.publicUrl },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    if (message === "Not authenticated") {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error("[screenshots] upload failed", err);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
