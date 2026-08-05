"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import { isValidBep20Address } from "@/lib/utils/validators";

export function ProfileForm({ currentWallet }: { currentWallet: string | null }) {
  const router = useRouter();
  const [wallet, setWallet] = useState(currentWallet ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wallet.trim() && !isValidBep20Address(wallet)) {
      setError("Enter a valid BEP20 (0x...) wallet address, or leave blank.");
      return;
    }
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: updateErr } = await supabase
      .from("profiles")
      .update({ usdt_wallet: wallet.trim() || null })
      .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "");

    setLoading(false);
    if (updateErr) {
      setError(updateErr.message);
      toast.error("Failed to update wallet.");
      return;
    }

    toast.success("Profile updated.");
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <Input
        label="USDT wallet (BEP20)"
        placeholder="0x..."
        value={wallet}
        onChange={(e) => setWallet(e.target.value)}
        hint="Your payout address for withdrawals. Keep it safe and correct."
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" loading={loading}>
        Save changes
      </Button>
    </form>
  );
}
