import {
  ShieldCheck,
  Bot,
  Eye,
  Lock,
  Scale,
  FileCheck,
} from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "True escrow",
    desc: "Both stakes are reserved in the database the moment the match is accepted. Funds only move after admin approval.",
  },
  {
    icon: Bot,
    title: "AI screenshot verification",
    desc: "OpenAI Vision reads player names, scores and the winner from both players' screenshots and checks they agree.",
  },
  {
    icon: Eye,
    title: "Human approval layer",
    desc: "Every deposit, withdrawal, and match payout is reviewed and approved by a real admin. No robots touching your money.",
  },
  {
    icon: Lock,
    title: "Double-spend protection",
    desc: "Atomic balance operations mean you can never stake the same USDT twice, and balances can never go negative.",
  },
  {
    icon: Scale,
    title: "Transparent fees",
    desc: "A flat 10% service fee on the pot. No hidden costs, no surprise charges.",
  },
  {
    icon: FileCheck,
    title: "Immutable ledger",
    desc: "Every financial action creates a permanent, uneditable ledger record for full auditability.",
  },
];

export function Features() {
  return (
    <section id="features" className="py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Features
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Built for trust, kept simple
          </h2>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border bg-surface p-6 transition hover:border-brand/40 hover:bg-surface-2"
            >
              <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <f.icon className="size-5" />
              </span>
              <h3 className="text-sm font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
