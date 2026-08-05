# Supabase setup

## 1. Database
Run `migrations/0001_init.sql` in the Supabase SQL editor (or `supabase db push`).

## 2. Storage bucket
Create a **public** bucket named `screenshots` (Dashboard → Storage → New bucket).
The app uploads match screenshots there and the AI + admin dashboard read them
via public URLs.

## 3. Auth
- Enable **Email** provider (and optionally **Google**) under
  Authentication → Providers.
- Add redirect URLs:
  - `http://localhost:3000/auth/callback` (dev)
  - `https://yourdomain.com/auth/callback` (prod)

## 4. Admin account
Promote a user to admin:
```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

## 5. Verifying money flow (quick QA checklist)
1. Create two users, promote one to admin.
2. User A submits a deposit → admin approves → available balance increases.
3. User A creates a match → stake reserved (available drops, reserved rises).
4. User B accepts → both stakes reserved; match status `accepted`.
5. Both upload result + stats screenshots → match advances to `ai_reviewing`
   then `pending_admin` (requires a working OPENAI_API_KEY).
6. Admin approves winner → winner credited 90% of pot, fee recorded, ledger rows written.

> No on-chain escrow. All escrow logic is application/database managed.
