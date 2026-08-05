import {
  Wallet,
  Swords,
  Camera,
  Bot,
  ShieldCheck,
  Trophy,
} from "lucide-react";

const steps = [
  {
    icon: Wallet,
    title: "Deposit USDT",
    desc: "Send USDT (BEP20) to our escrow wallet and submit your transaction hash. An admin verifies your deposit and your balance updates.",
  },
  {
    icon: Swords,
    title: "Create & accept",
    desc: "Challenge a player by username with a stake. When they accept, both stakes are locked into escrow — nobody can touch them.",
  },
  {
    icon: Camera,
    title: "Play & screenshot",
    desc: "Play your eFootball match, then both players upload the result and statistics screenshots.",
  },
  {
    icon: Bot,
    title: "AI reads the result",
    desc: "Our AI uses OCR to read the score, player names and winner from both sets of screenshots and cross-checks them.",
  },
  {
    icon: ShieldCheck,
    title: "Admin approves",
    desc: "A human admin reviews the AI verdict and approves the winner before any money moves.",
  },
  {
    icon: Trophy,
    title: "Winner gets paid",
    desc: "The winner receives 90% of the pot. P2PGAMER keeps a 10% service fee. Every step is recorded in an immutable ledger.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="border-t border-border bg-base-raised py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            How it works
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            From challenge to payout in six steps
          </h2>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="group relative rounded-2xl border border-border bg-surface p-6 transition hover:border-brand/40"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <s.icon className="size-5" />
                </span>
                <span className="text-4xl font-black text-surface-3 transition group-hover:text-brand/30">
                  {i + 1}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
