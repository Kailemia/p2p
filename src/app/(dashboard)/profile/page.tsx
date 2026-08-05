import { redirect } from "next/navigation";
import { AtSign, Mail, Wallet, Swords, Trophy, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { formatUsdt, shortAddress } from "@/lib/utils/format";
import type { Profile } from "@/types";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: balance }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("balances")
      .select("available, reserved")
      .eq("user_id", user.id)
      .single(),
  ]);
  const p = profile as Profile | null;

  // Stats
  const { count: played } = await supabase
    .from("match_participants")
    .select("match_id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { count: wins } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("winner_id", user.id)
    .eq("status", "completed");

  const { data: earningsRows } = await supabase
    .from("transactions")
    .select("amount")
    .eq("user_id", user.id)
    .gt("amount", 0);
  const earnings = (earningsRows ?? []).reduce((s, r) => s + Number(r.amount), 0);

  const playedCount = played ?? 0;
  const winsCount = wins ?? 0;
  const losses = Math.max(0, playedCount - winsCount);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">Profile</h1>
        <p className="text-sm text-ink-muted">Your account details and statistics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Swords} label="Matches played" value={playedCount} />
        <StatCard icon={Trophy} label="Wins" value={winsCount} tone="green" />
        <StatCard icon={TrendingUp} label="Losses" value={losses} tone="default" />
        <StatCard icon={Wallet} label="Total earnings" value={formatUsdt(earnings)} tone="green" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account" />
          <CardBody className="space-y-4">
            <Row icon={AtSign} label="Username" value={`@${p?.username ?? "—"}`} />
            <Row icon={Mail} label="Email" value={p?.email ?? user.email ?? "—"} />
            <Row
              icon={Wallet}
              label="USDT wallet"
              value={p?.usdt_wallet ? shortAddress(p.usdt_wallet) : "Not set"}
            />
            <Row
              icon={Wallet}
              label="Available balance"
              value={formatUsdt(Number(balance?.available ?? 0))}
            />
            <Row
              icon={Wallet}
              label="Reserved in escrow"
              value={formatUsdt(Number(balance?.reserved ?? 0))}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Payout settings" subtitle="Update your withdrawal wallet" />
          <CardBody>
            <ProfileForm currentWallet={p?.usdt_wallet ?? null} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2 text-sm text-ink-muted">
        <Icon className="size-4" /> {label}
      </span>
      <span className="truncate text-sm font-medium text-ink">{value}</span>
    </div>
  );
}
