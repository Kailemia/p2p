"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  DEPOSIT_WALLET_ADDRESS,
  SUPPORTED_ASSET,
  SUPPORTED_NETWORK,
} from "@/lib/config";
import { isValidAmount, isValidTxHash } from "@/lib/utils/validators";

export function DepositForm() {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copyWallet = async () => {
    await navigator.clipboard.writeText(DEPOSIT_WALLET_ADDRESS);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!isValidAmount(amt)) {
      setError("Enter a valid amount (positive number, max 1,000,000).");
      return;
    }
    if (!isValidTxHash(txHash)) {
      setError("Enter a valid transaction hash (10-100 hex characters).");
      return;
    }
    setError(null);
    setLoading(true);

    const res = await fetch("/api/deposits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amt, tx_hash: txHash.trim() }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(json.error ?? "Failed to submit deposit.");
      toast.error(json.error ?? "Failed to submit deposit.");
      setLoading(false);
      return;
    }

    toast.success("Deposit submitted. Waiting for admin verification.");
    setAmount("");
    setTxHash("");
    router.refresh();
    setLoading(false);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Deposit wallet card */}
      <div className="rounded-2xl border border-brand/30 bg-brand-soft p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">
          Send {SUPPORTED_ASSET} ({SUPPORTED_NETWORK}) to this address
        </p>
        <div className="mt-3 flex items-center gap-2">
          <code className="flex-1 truncate rounded-xl bg-base-raised px-3 py-2.5 text-xs text-ink">
            {DEPOSIT_WALLET_ADDRESS}
          </code>
          <Button type="button" variant="secondary" size="sm" onClick={copyWallet}>
            {copied ? <Check className="size-4 text-brand" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-ink-muted">
          Only send {SUPPORTED_ASSET} on the {SUPPORTED_NETWORK} network. Sending
          other assets/networks may result in permanent loss.
        </p>
      </div>

      <Input
        label={`Amount (${SUPPORTED_ASSET})`}
        type="number"
        min="0"
        step="any"
        required
        placeholder="100.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        hint="Your balance updates after admin verifies the transaction."
      />
      <Input
        label="Transaction hash"
        required
        placeholder="0x..." 
        value={txHash}
        onChange={(e) => setTxHash(e.target.value)}
        hint="Paste the BSC tx hash from your wallet. Admin verifies it manually."
      />

      {error && <p className="text-xs text-danger">{error}</p>}

      <Button type="submit" fullWidth loading={loading}>
        Submit deposit for verification
      </Button>
    </form>
  );
}
