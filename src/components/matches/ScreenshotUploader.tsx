"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Upload, ImageIcon, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import type { Screenshot, ScreenshotType } from "@/types";

interface ExistingShot {
  type: ScreenshotType;
  public_url: string | null;
}

/**
 * Lets a participant upload (or replace) their result + statistics screenshots.
 */
export function ScreenshotUploader({
  matchId,
  existing,
  canUpload,
}: {
  matchId: string;
  existing: ExistingShot[];
  canUpload: boolean;
}) {
  const router = useRouter();
  const resultRef = useRef<HTMLInputElement>(null);
  const statsRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<ScreenshotType | null>(null);

  const existingResult = existing.find((s) => s.type === "result");
  const existingStats = existing.find((s) => s.type === "stats");

  const upload = async (type: ScreenshotType, file: File) => {
    setUploading(type);
    const form = new FormData();
    form.append("file", file);
    form.append("type", type);

    const res = await fetch(`/api/matches/${matchId}/screenshots`, {
      method: "POST",
      body: form,
    });
    const json = await res.json().catch(() => ({}));

    setUploading(null);
    if (!res.ok) {
      toast.error(json.error ?? "Upload failed.");
      return;
    }

    toast.success(
      type === "result"
        ? "Result screenshot uploaded."
        : "Statistics screenshot uploaded."
    );
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Upload your screenshots
      </p>
      <p className="text-xs text-ink-faint">
        Upload a <b>match result</b> screenshot and a <b>statistics</b>{" "}
        screenshot from the final screen. The AI reads the score and player
        names to verify the outcome.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <UploadSlot
          label="Match result screenshot"
          uploaded={existingResult?.public_url ?? null}
          uploading={uploading === "result"}
          disabled={!canUpload}
          onPick={() => resultRef.current?.click()}
        />
        <UploadSlot
          label="Statistics screenshot"
          uploaded={existingStats?.public_url ?? null}
          uploading={uploading === "stats"}
          disabled={!canUpload}
          onPick={() => statsRef.current?.click()}
        />
      </div>

      <input
        ref={resultRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload("result", f);
          e.target.value = "";
        }}
      />
      <input
        ref={statsRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload("stats", f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function UploadSlot({
  label,
  uploaded,
  uploading,
  disabled,
  onPick,
}: {
  label: string;
  uploaded: string | null;
  uploading: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface-2",
        uploaded && "border-brand/40"
      )}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <p className="text-xs font-medium text-ink">{label}</p>
        {uploaded && (
          <span className="flex items-center gap-1 text-[11px] text-brand">
            <CheckCircle2 className="size-3.5" /> Uploaded
          </span>
        )}
      </div>

      {uploaded ? (
        <div className="relative h-40 w-full bg-base-raised">
          <Image
            src={uploaded}
            alt={label}
            fill
            className="object-contain"
            unoptimized
          />
        </div>
      ) : (
        <button
          onClick={onPick}
          disabled={disabled || uploading}
          className="flex h-40 w-full flex-col items-center justify-center gap-2 text-ink-faint transition hover:bg-surface-3 hover:text-ink-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? (
            <span className="size-6 animate-spin rounded-full border-2 border-brand/30 border-t-brand" />
          ) : (
            <>
              <ImageIcon className="size-6" />
              <span className="text-xs">Click to upload</span>
            </>
          )}
        </button>
      )}

      <div className="border-t border-border px-4 py-3">
        <Button
          type="button"
          variant={uploaded ? "outline" : "secondary"}
          size="sm"
          fullWidth
          disabled={disabled || uploading}
          onClick={onPick}
        >
          <Upload className="size-3.5" /> {uploaded ? "Replace" : "Upload"} {label.split(" ")[0].toLowerCase()}
        </Button>
      </div>
    </div>
  );
}
