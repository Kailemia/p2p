# P2PGAMER — Copilot Workspace Instructions

## Project overview
P2PGAMER is a Next.js 15 (App Router) escrow platform for eFootball player
wagers. It uses Supabase (Auth, Postgres, Storage) and OpenAI Vision.

## Conventions
- All financial match logic lives in `src/lib/escrow/engine.ts`.
- Balance changes go ONLY through the atomic RPC functions defined in
  `supabase/migrations/0001_init.sql` (`reserve_stake`, `release_stake`,
  `credit_balance`, `consume_reserved`, `debit_balance`).
- Every financial action must write an immutable ledger row via
  `recordLedger` in `src/lib/finance.ts`.
- Never allow automatic payouts. Every payout requires explicit admin approval.
- Use `requireAdmin()` (`src/lib/auth/guards.ts`) in every admin API route.
- Server-only code that touches the service role must import from
  `src/lib/supabase/admin.ts` and must never be imported into client components.
- Use the existing dark theme (Tailwind palette in `tailwind.config.ts`) and the
  shared UI components in `src/components/ui/`.
- Match state machine lives in `advanceAfterUpload` / `runAIReview` in the
  escrow engine.

## Commands
- `npm run dev` — development
- `npm run build` — production build
- `npm run lint` — ESLint

## Env
Copy `.env.local.example` → `.env.local`. Never commit `.env.local`.
