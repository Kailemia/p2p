"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Handshake } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatUsdt } from "@/lib/utils/format";

export function AcceptMatchButton({
  matchId,
  stake,
  pot,
}: {
  matchId: string;
  stake: number;
  pot: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const accept = async () => {
    setLoading(true);
    const res = await fetch(`/api/matches/${matchId}/accept`, { method: "POST" });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      toast.error(json.error ?? "Failed to accept match.");
      setLoading(false);
      return;
    }

    toast.success(`Match accepted! ${formatUsdt(stake)} locked into escrow.`);
    router.refresh();
  };

  return (
    <Button onClick={accept} loading={loading} size="lg" fullWidth>
      <Handshake className="size-4" /> Accept match & lock {formatUsdt(stake)}
    </Button>
  );
}
