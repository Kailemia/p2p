"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { isValidAmount } from "@/lib/utils/validators";
import { formatUsdt } from "@/lib/utils/format";
import { PLATFORM_FEE_RATE } from "@/lib/config";

export function CreateMatchForm({ available }: { available: number }) {
  const router = useRouter();
  const [stake, setStake] = useState("");
  const [opponentUsername, setOpponentUsername] = useState("");
  const [matchType, setMatchType] = useState("friendly");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stakeNum = Number(stake) || 0;
  const pot = stakeNum * 2;
  const fee = pot * PLATFORM_FEE_RATE;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAmount(stakeNum)) {
      setError("Enter a valid stake amount.");
      return;
    }
    if (stakeNum > available) {
      setError("Insufficient balance for this stake.");
      return;
    }
    if (!opponentUsername.trim()) {
      setError("Enter your opponent's username.");
      return;
    }
    setError(null);
    setLoading(true);

    const res = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stake: stakeNum,
        opponentUsername: opponentUsername.trim(),
        matchType,
        notes: notes || undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(json.error ?? "Failed to create match.");
      toast.error(json.error ?? "Failed to create match.");
      setLoading(false);
      return;
    }

    toast.success("Match created! Your stake is reserved.");
    router.push(`/matches/${json.match?.id}`);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Input
        label="Opponent username"
        required
        placeholder="e.g. LegendKiller"
        value={opponentUsername}
        onChange={(e) => setOpponentUsername(e.target.value)}
        hint="They'll receive an invitation and must accept it."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Stake amount (USDT)"
          type="number"
          min="0"
          step="any"
          required
          placeholder="20.00"
          value={stake}
          onChange={(e) => setStake(e.target.value)}
          hint={`Available: ${formatUsdt(available)}`}
        />
        <Select
          label="Match type"
          options={[
            { value: "friendly", label: "Friendly" },
            { value: "dream_team", label: "Dream Team" },
          ]}
          value={matchType}
          onChange={(e) => setMatchType(e.target.value)}
        />
      </div>
      <Textarea
        label="Notes (optional)"
        placeholder="Rules, kickoff time, etc."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      {/* Live escrow preview */}
      {stakeNum > 0 && (
        <div className="rounded-2xl border border-border bg-surface-2 p-4 animate-fade-up">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Escrow preview
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Your stake (reserved now)</span>
              <span className="font-medium text-ink">{formatUsdt(stakeNum)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Opponent stake</span>
              <span className="font-medium text-ink">{formatUsdt(stakeNum)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-ink-muted">Total pot</span>
              <span className="font-semibold text-ink">{formatUsdt(pot)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Winner receives (after 10% fee)</span>
              <span className="font-semibold text-brand">{formatUsdt(pot - fee)}</span>
            </div>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}

      <Button type="submit" fullWidth loading={loading}>
        Create match & reserve stake
      </Button>
    </form>
  );
}
