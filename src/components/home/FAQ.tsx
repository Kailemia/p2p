"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const faqs = [
  {
    q: "What happens if my opponent never accepts the match?",
    a: "If the match is never accepted, an admin can cancel it and your stake is automatically refunded to your available balance. You can also cancel a waiting match from your matches page.",
  },
  {
    q: "How does the AI determine the winner?",
    a: "Both players upload their result and statistics screenshots. Our AI reads the player names and final score from each set. If both screenshots report the same score, the winner is determined automatically. If they conflict, the match is flagged for manual admin review.",
  },
  {
    q: "Is the winner paid out automatically?",
    a: "No. A human admin always reviews the AI verdict and manually approves the payout. This is a deliberate design decision for safety — no automatic payouts, ever.",
  },
  {
    q: "Which crypto do you accept?",
    a: "Only USDT on the Binance Smart Chain (BEP20). Deposits and withdrawals go through a single platform wallet that admin verifies manually.",
  },
  {
    q: "What is the platform fee?",
    a: "A flat 10% of the total pot. For example, a 40 USDT pot pays the winner 36 USDT and the platform keeps 4 USDT.",
  },
  {
    q: "What if I don't have enough balance to accept a match?",
    a: "You need the full stake available in your balance. Deposit USDT, wait for admin approval, and then you can accept. The stake is locked in escrow when you accept.",
  },
  {
    q: "Can the AI be wrong?",
    a: "Yes, that's why a human admin reviews every result. If the screenshots are unclear or conflict, the admin can request new screenshots, reject the result, or manually decide the winner.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-border py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            FAQ
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-12 space-y-3">
          {faqs.map((f, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-medium text-ink">{f.q}</span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-ink-muted transition-transform",
                    open === i && "rotate-180 text-brand"
                  )}
                />
              </button>
              {open === i && (
                <div className="border-t border-border px-5 py-4 animate-fade-up">
                  <p className="text-sm leading-relaxed text-ink-muted">{f.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
