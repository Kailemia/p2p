import Link from "next/link";
import { ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

const stats = [
  { value: "10%", label: "Flat service fee" },
  { value: "USDT", label: "BEP20 only" },
  { value: "AI", label: "Screenshot verification" },
  { value: "24/7", label: "Admin review" },
];

export function Hero() {
  return (
    <section className="p2-hero-glow relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-24 text-center sm:px-6 sm:pt-32">
        <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-brand/30 bg-brand-soft px-4 py-1.5 text-xs font-medium text-brand animate-fade-up">
          <Sparkles className="size-3.5" />
          AI-powered eFootball match escrow
        </div>

        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-6xl animate-fade-up">
          Wager on eFootball.
          <br />
          <span className="text-brand">Play fair. Get paid.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-balance text-base text-ink-muted sm:text-lg animate-fade-up">
          P2PGAMER holds both players&apos; USDT in escrow until the match is
          done. Upload your screenshots, let our AI read the score, and get
          your winnings after a quick admin approval.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row animate-fade-up">
          <Link href="/register">
            <Button size="lg" className="w-full sm:w-auto">
              Create free account <ArrowRight className="size-4" />
            </Button>
          </Link>
          <Link href="/#how">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              How it works
            </Button>
          </Link>
        </div>

        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4 animate-fade-up">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-border bg-surface/60 px-4 py-5 backdrop-blur"
            >
              <p className="text-xl font-bold text-brand">{s.value}</p>
              <p className="mt-1 text-xs text-ink-muted">{s.label}</p>
            </div>
          ))}
        </div>

        <p className="mx-auto mt-10 flex w-fit items-center gap-2 rounded-full border border-border bg-surface/40 px-4 py-2 text-xs text-ink-faint animate-fade-up">
          <ShieldCheck className="size-4 text-brand" />
          Every payout is manually approved by an admin. No automatic payouts.
        </p>
      </div>
    </section>
  );
}
