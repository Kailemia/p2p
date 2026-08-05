"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SUPPORTED_ASSET, SUPPORTED_NETWORK } from "@/lib/config";
import { isValidAmount, isValidBep20Address } from "@/lib/utils/validators";

export function WithdrawForm() {
  const router = useRouter();
  const [wallet, setWallet] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!isValidAmount(amt)) {
      setError("Enter a valid amount.");
      return;
    }
    if (!isValidBep20Address(wallet)) {
      setError("Enter a valid BEP20 (0x...) wallet address.");
      return;
    }
    setError(null);
    setLoading(true);

    const res = await fetch("/api/withdrawals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amt, wallet_address: wallet.trim() }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(json.error ?? "Failed to submit withdrawal.");
      toast.error(json.error ?? "Failed to submit withdrawal.");
      setLoading(false);
      return;
    }

    toast.success("Withdrawal submitted. Admin will approve it shortly.");
    setWallet("");
    setAmount("");
    router.refresh();
    setLoading(false);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Input
        label={`Wallet address (${SUPPORTED_ASSET} · ${SUPPORTED_NETWORK})`}
        required
        placeholder="0x..."
        value={wallet}
        onChange={(e) => setWallet(e.target.value)}
        hint="Double-check this address - the network is BEP20."
      />
      <Input
        label="Amount (USDT)"
        type="number"
        min="0"
        step="any"
        required
        placeholder="50.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        hint="Withdrawn from your available balance after admin approval."
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" fullWidth loading={loading}>
        Request withdrawal
      </Button>
    </form>
  );
}
