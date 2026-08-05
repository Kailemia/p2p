"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Check, X } from "lucide-react";

export function WithdrawalActions({ withdrawalId }: { withdrawalId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);

  const act = async (action: "approve" | "reject") => {
    const confirmed = window.confirm(
      action === "approve"
        ? "Approve this withdrawal and send the payout?"
        : "Reject this withdrawal request?"
    );
    if (!confirmed) return;

    setBusy(action);
    const res = await fetch(`/api/admin/withdrawals/${withdrawalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(null);

    if (!res.ok) {
      toast.error(json.error ?? "Action failed.");
      return;
    }
    toast.success(
      action === "approve" ? "Withdrawal approved." : "Withdrawal rejected."
    );
    router.refresh();
  };

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="primary"
        loading={busy === "approve"}
        disabled={busy !== null}
        onClick={() => act("approve")}
      >
        <Check className="size-3.5" /> Approve
      </Button>
      <Button
        size="sm"
        variant="danger"
        loading={busy === "reject"}
        disabled={busy !== null}
        onClick={() => act("reject")}
      >
        <X className="size-3.5" /> Reject
      </Button>
    </div>
  );
}
