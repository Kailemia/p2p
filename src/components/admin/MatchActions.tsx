"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Trophy, Camera, XCircle, Flag } from "lucide-react";
import { formatUsdt } from "@/lib/utils/format";

export interface AdminMatchParticipant {
  user_id: string;
  username: string;
  role: string;
}

export function MatchActions({
  matchId,
  status,
  participants,
  stake,
}: {
  matchId: string;
  status: string;
  participants: AdminMatchParticipant[];
  stake: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [winnerId, setWinnerId] = useState<string>("");

  const isReviewable = status === "pending_admin" || status === "disputed";
  const isActive = !["completed", "cancelled"].includes(status);

  const post = async (body: Record<string, unknown>) => {
    setBusy(true);
    const res = await fetch(`/api/admin/matches/${matchId}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      toast.error(json.error ?? "Action failed.");
      return false;
    }
    toast.success("Action applied.");
    setApproveOpen(false);
    router.refresh();
    return true;
  };

  const approveWinner = async () => {
    if (!winnerId) {
      toast.error("Select the winner first.");
      return;
    }
    const ok = await post({ action: "approve_winner", winnerId });
    if (ok) toast.success("Winner approved. Funds released.");
  };

  return (
    <div className="space-y-3">
      {isReviewable && (
        <div className="rounded-2xl border border-brand/40 bg-brand-soft/20 p-4">
          <p className="text-sm font-semibold text-ink">Review result</p>
          <p className="mt-1 text-xs text-ink-muted">
            Confirm the winner to release funds. The winner receives 90% of the
            pot ({formatUsdt(stake * 2 * 0.9)}).
          </p>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => {
              setWinnerId(participants[0]?.user_id ?? "");
              setApproveOpen(true);
            }}
          >
            <Trophy className="size-4" /> Approve winner
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          disabled={!isActive}
          onClick={() =>
            window.confirm("Request new screenshots from both players?")
              ? post({ action: "request_screenshots" })
              : undefined
          }
        >
          <Camera className="size-4" /> Request new screenshots
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={busy}
          disabled={!isActive}
          onClick={() =>
            window.confirm("Reject the AI result and mark as disputed?")
              ? post({ action: "reject" })
              : undefined
          }
        >
          <Flag className="size-4" /> Reject result
        </Button>
        <Button
          size="sm"
          variant="danger"
          loading={busy}
          disabled={!isActive}
          onClick={() =>
            window.confirm(
              `Cancel this match and refund both ${formatUsdt(stake)} stakes?`
            )
              ? post({ action: "cancel" })
              : undefined
          }
        >
          <XCircle className="size-4" /> Cancel match
        </Button>
      </div>

      <Modal open={approveOpen} onClose={() => setApproveOpen(false)} title="Approve winner">
        <div className="space-y-4">
          <p className="text-sm text-ink-muted">
            Select the winner. Both stakes will be consumed; the winner receives
            90% of the pot and the platform keeps 10%.
          </p>
          <div className="space-y-2">
            {participants.map((p) => (
              <label
                key={p.user_id}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 transition hover:border-brand/40"
              >
                <input
                  type="radio"
                  name="winner"
                  value={p.user_id}
                  checked={winnerId === p.user_id}
                  onChange={() => setWinnerId(p.user_id)}
                  className="accent-brand"
                />
                <div>
                  <p className="text-sm font-medium text-ink">
                    {p.role === "creator" ? "Player A" : "Player B"} · @{p.username}
                  </p>
                  <p className="text-xs text-ink-faint">
                    Receives {formatUsdt(stake * 2 * 0.9)}
                  </p>
                </div>
              </label>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              fullWidth
              loading={busy}
              onClick={approveWinner}
            >
              <Trophy className="size-4" /> Approve & release funds
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
