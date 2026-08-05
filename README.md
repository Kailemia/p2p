<p align="center">
  <strong>P2PGAMER</strong><br/>
  Secure escrow platform for eFootball player wagers
</p>

P2PGAMER is a simple, modern escrow web app for **eFootball** matches. Two
players wager **USDT (BEP20)** on a match. The platform holds both stakes until
the match is done, uses **AI vision (OpenAI)** to read the players' screenshots,
and only releases funds after a **human admin** approves the winner.

> ⚠️ This is a **database-managed escrow** — there are **no smart contracts and
> no on-chain escrow**. All money logic lives in the application database and is
> settled by admins.

---

## Tech Stack

- **Next.js 15** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS** (dark theme, green accent)
- **Supabase** — Auth (email/password + Google), Postgres, Storage
- **OpenAI Vision** — screenshot OCR / analysis
- Deployable on **Vercel**

---

## Getting Started

### 1. Prerequisites

- Node.js 18.18+ and npm
- A Supabase project
- An OpenAI API key

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

Copy `.env.local.example` to `.env.local` and fill in:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (public, safe in browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (**server only**) |
| `OPENAI_API_KEY` | OpenAI key for screenshot analysis |
| `OPENAI_VISION_MODEL` | Model, e.g. `gpt-4o-mini` |
| `NEXT_PUBLIC_DEPOSIT_WALLET_ADDRESS` | The single USDT (BEP20) deposit wallet |
| `PLATFORM_FEE_RATE` | `0.10` (10% service fee) |

### 4. Set up the database

Run **`supabase/migrations/0001_init.sql`** in the Supabase SQL editor
(or with `supabase db push`). This creates all tables, RLS policies, triggers,
and the atomic balance RPC functions.

### 5. Create the storage bucket

Create a public bucket named **`screenshots`** in Supabase Storage
(Dashboard → Storage → New bucket → name: `screenshots`, public). The AI and
admin dashboard read screenshot URLs from this bucket.

### 6. Promote an admin

Make one of your users an admin:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

### 7. Run

```bash
npm run dev
```

Open http://localhost:3000.

---

## How it works (the match flow)

1. Player deposits USDT to the platform wallet and submits the tx hash.
2. Admin verifies the deposit → balance updates.
3. Player creates a match (stake, opponent username, type) → **stake reserved**.
4. Opponent accepts → **their stake reserved**. Pot is now `2 × stake`.
5. Both players play eFootball.
6. Both upload **result + statistics screenshots** (stored in Supabase Storage).
7. **AI** reads player names, score and winner from each set and cross-checks them.
8. Admin reviews the AI verdict (approve / reject / request new screenshots / cancel).
9. Admin approves the winner → winner receives **90% of the pot**, platform keeps **10%**.
10. Every financial action writes an **immutable ledger row**.

## Escrow math

```
Player A stake:  20 USDT
Player B stake:  20 USDT
Pot:             40 USDT
Platform fee 10%: 4 USDT
Winner receives: 36 USDT
```

---

## Project structure

```
src/
├── middleware.ts            # Auth + route protection
├── app/
│   ├── page.tsx             # Homepage (hero, how it works, features, FAQ)
│   ├── login/ register/     # Auth pages
│   ├── auth/callback/       # OAuth callback
│   ├── (dashboard)/         # Authenticated area
│   │   ├── dashboard/ deposit/ withdraw/ matches/ profile/ notifications/
│   ├── (admin)/             # Admin area (enforces is_admin)
│   │   └── admin/           # overview, deposits, withdrawals, matches, users
│   └── api/                 # Route handlers (matches, screenshots, admin decisions…)
├── components/
│   ├── ui/                  # Button, Card, Input, Badge, Modal…
│   ├── layout/              # Navbar, Footer, DashboardShell
│   ├── home/  dashboard/ matches/ admin/  profile/ notifications/  auth/
├── lib/
│   ├── supabase/            # client / server / admin clients
│   ├── escrow/engine.ts     # ⭐ all financial match logic
│   ├── ai/vision.ts         # OpenAI Vision analysis
│   ├── finance.ts           # immutable ledger + notifications + admin logs
│   ├── auth/guards.ts       # requireUser / requireAdmin
│   └── utils/  config.ts  constants
└── types/                   # Shared domain types
supabase/migrations/0001_init.sql
```

---

## Security model

- **Row Level Security** on every table; users can only read/write their own rows.
- Balance mutations go **only** through `SECURITY DEFINER` RPC functions
  (`reserve_stake`, `release_stake`, `credit_balance`, `consume_reserved`,
  `debit_balance`) that are **atomic and double-spend safe**.
- Admins are enforced in middleware **and** in the admin layout **and** in every
  admin API route via `requireAdmin()`.
- The **ledger is immutable**: transactions are insert-only, never updated or deleted.
- Users cannot edit match results; screenshots can only be uploaded by
  participants, and only while the match is in an uploadable state.
- Duplicate/replacement uploads are handled safely (old storage object removed).

## Nice-to-haves included

- Search users by username (admin)
- Match history + profile statistics (wins / losses / earnings)
- Admin filters for pending matches
- Automatic-ish image handling: type + size validation before upload
- Mobile-friendly responsive UI
- In-app notifications for every important event
- Dispute system: admin can override/reject the AI decision

## Deploy on Vercel

1. Push the repo to GitHub.
2. Import into Vercel (framework preset: Next.js).
3. Add all env vars from `.env.local.example`.
4. Deploy. Auth redirect URLs must be updated in Supabase to your production URL.

---

*P2PGAMER is not affiliated with Konami or eFootball. Play responsibly.*
