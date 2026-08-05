import { ShieldAlert, HandCoins, AlertTriangle, BadgeCheck } from "lucide-react";

const points = [
  {
    icon: ShieldAlert,
    title: "No more trust issues",
    desc: "You don't have to trust your opponent. Both sides pay into escrow first, so nobody can run off with the winnings.",
  },
  {
    icon: HandCoins,
    title: "No chargebacks",
    desc: "The platform holds the funds. Once a winner is approved, the payout is settled instantly and permanently.",
  },
  {
    icon: AlertTriangle,
    title: "Disputes handled",
    desc: "If the AI can't verify the screenshots, an admin steps in to resolve it manually.",
  },
  {
    icon: BadgeCheck,
    title: "Auditable & fair",
    desc: "An immutable ledger records every transaction, and payouts require human approval.",
  },
];

export function WhyEscrow() {
  return (
    <section className="border-t border-border bg-base-raised py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Why use escrow
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Friendly games stay friendly
          </h2>
          <p className="mt-4 text-ink-muted">
            Playing for money with strangers is risky. P2PGAMER removes the
            risk by holding both stakes in escrow and verifying the result with
            AI plus a human admin before releasing any funds.
          </p>

          <div className="mt-8 space-y-5">
            {points.map((p) => (
              <div key={p.title} className="flex gap-4">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <p.icon className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{p.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Escrow math card */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Example settlement
          </p>
          <div className="mt-5 space-y-3">
            <Row label="Player A stake" value="20 USDT" />
            <Row label="Player B stake" value="20 USDT" />
            <Row label="Total pot" value="40 USDT" strong />
            <Row label="Platform fee (10%)" value="- 4 USDT" warn />
            <div className="border-t border-border pt-3">
              <Row label="Winner receives" value="36 USDT" green strong />
            </div>
          </div>
          <p className="mt-5 rounded-xl bg-surface-2 p-3 text-xs leading-relaxed text-ink-muted">
            Funds are released only after both players upload screenshots, the
            AI agrees on a result, and an admin clicks <b>Approve</b>.
          </p>
        </div>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  strong,
  green,
  warn,
}: {
  label: string;
  value: string;
  strong?: boolean;
  green?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-muted">{label}</span>
      <span
        className={`font-semibold ${
          green ? "text-brand" : warn ? "text-warning" : strong ? "text-ink" : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
