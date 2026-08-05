-- ==========================================================================
-- P2PGAMER - Initial schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
--
-- Tables: profiles, balances, deposits, withdrawals, matches,
--         match_participants, screenshots, transactions, notifications,
--         admin_logs
-- ==========================================================================

create extension if not exists "pgcrypto";

-- --------------------------------------------------------------------------
-- Enums
-- --------------------------------------------------------------------------
create type public.match_status as enum (
  'waiting',            -- created, waiting for opponent to accept
  'accepted',           -- opponent joined, both stakes locked
  'in_progress',        -- match is being played (screenshots in progress)
  'waiting_screenshots',-- waiting for both players to upload
  'ai_reviewing',       -- AI is analyzing screenshots
  'pending_admin',      -- AI result ready, awaiting admin approval
  'completed',          -- admin approved, funds released
  'cancelled',          -- no match played
  'disputed'            -- admin needs to override / investigate
);

create type public.deposit_status as enum ('pending', 'approved', 'rejected');
create type public.withdrawal_status as enum ('pending', 'approved', 'rejected');
create type public.match_type as enum ('friendly', 'dream_team');
create type public.screenshot_type as enum ('result', 'stats');

create type public.transaction_type as enum (
  'deposit',
  'withdrawal',
  'stake_reserved',
  'stake_released',
  'escrow_created',
  'escrow_released',
  'platform_fee',
  'refund',
  'adjustment'
);

create type public.ai_result as enum (
  'player_a_win',
  'player_b_win',
  'draw',
  'conflict',
  'unclear'
);

-- --------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- --------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text not null unique,
  email         text not null,
  usdt_wallet   text,
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Balances
-- available = spendable, reserved = locked inside matches
-- --------------------------------------------------------------------------
create table public.balances (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  available   numeric(18, 6) not null default 0 check (available >= 0),
  reserved    numeric(18, 6) not null default 0 check (reserved >= 0),
  updated_at  timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Deposits (USDT BEP20, manual verification)
-- --------------------------------------------------------------------------
create table public.deposits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id),
  amount        numeric(18, 6) not null check (amount > 0),
  tx_hash       text not null,
  network       text not null default 'BEP20',
  asset         text not null default 'USDT',
  status        public.deposit_status not null default 'pending',
  admin_note    text,
  verified_by   uuid references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Withdrawals (USDT BEP20, manual approval)
-- --------------------------------------------------------------------------
create table public.withdrawals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id),
  amount          numeric(18, 6) not null check (amount > 0),
  wallet_address  text not null,
  network         text not null default 'BEP20',
  asset           text not null default 'USDT',
  status          public.withdrawal_status not null default 'pending',
  admin_note      text,
  verified_by     uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Matches
-- --------------------------------------------------------------------------
create table public.matches (
  id                  uuid primary key default gen_random_uuid(),
  status              public.match_status not null default 'waiting',
  match_type          public.match_type not null default 'friendly',
  stake               numeric(18, 6) not null check (stake > 0),
  pot                 numeric(18, 6) not null default 0,
  platform_fee        numeric(18, 6) not null default 0,
  winner_payout       numeric(18, 6) not null default 0,
  notes               text,
  opponent_username   text,                          -- username at creation time
  created_by          uuid not null references public.profiles(id),
  winner_id           uuid references public.profiles(id),

  -- AI review
  ai_result           public.ai_result,
  ai_confidence       numeric(5, 2),                 -- 0..100
  ai_summary          jsonb,                         -- raw AI JSON payload
  needs_admin_review  boolean not null default false,

  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  completed_at        timestamptz
);

-- --------------------------------------------------------------------------
-- Match participants
-- --------------------------------------------------------------------------
create table public.match_participants (
  match_id        uuid not null references public.matches(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  role            text not null check (role in ('creator', 'opponent')),
  stake           numeric(18, 6) not null,
  has_uploaded    boolean not null default false,
  joined_at       timestamptz not null default now(),
  primary key (match_id, user_id)
);

-- --------------------------------------------------------------------------
-- Screenshots (stored in Supabase Storage)
-- --------------------------------------------------------------------------
create table public.screenshots (
  id            uuid primary key default gen_random_uuid(),
  match_id      uuid not null references public.matches(id) on delete cascade,
  user_id       uuid not null references public.profiles(id),
  type          public.screenshot_type not null,
  storage_path  text not null,      -- storage object path
  public_url    text,
  created_at    timestamptz not null default now(),
  -- one screenshot of each type per player per match
  unique (match_id, user_id, type)
);

-- --------------------------------------------------------------------------
-- Transactions - IMMUTABLE ledger. Never update, never delete.
-- --------------------------------------------------------------------------
create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.profiles(id),
  match_id        uuid references public.matches(id),
  type            public.transaction_type not null,
  amount          numeric(18, 6) not null,
  balance_after   numeric(18, 6),
  reference       text,             -- human readable reference e.g. "Deposit #abc"
  metadata        jsonb,
  created_at      timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Notifications
-- --------------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        text not null,          -- deposit_approved, match_accepted, ...
  title       text not null,
  body        text,
  link        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Admin logs
-- --------------------------------------------------------------------------
create table public.admin_logs (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid not null references public.profiles(id),
  action      text not null,
  target_type text,
  target_id   uuid,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Indexes
-- --------------------------------------------------------------------------
create index idx_deposits_user on public.deposits(user_id);
create index idx_deposits_status on public.deposits(status);
create index idx_withdrawals_user on public.withdrawals(user_id);
create index idx_withdrawals_status on public.withdrawals(status);
create index idx_matches_status on public.matches(status);
create index idx_matches_created_by on public.matches(created_by);
create index idx_matches_winner on public.matches(winner_id);
create index idx_participants_user on public.match_participants(user_id);
create index idx_screenshots_match on public.screenshots(match_id);
create index idx_transactions_user on public.transactions(user_id);
create index idx_transactions_match on public.transactions(match_id);
create index idx_notifications_user on public.notifications(user_id, read);
create index idx_admin_logs_admin on public.admin_logs(admin_id);

-- ==========================================================================
-- Triggers
-- ==========================================================================

-- Auto-create profile + balance when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.balances (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep profile email in sync with auth.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update of email on auth.users
  for each row execute procedure public.sync_profile_email();

-- Bump matches.updated_at automatically.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger matches_touch_updated_at
  before update on public.matches
  for each row execute procedure public.touch_updated_at();

create trigger deposits_touch_updated_at
  before update on public.deposits
  for each row execute procedure public.touch_updated_at();

create trigger withdrawals_touch_updated_at
  before update on public.withdrawals
  for each row execute procedure public.touch_updated_at();

-- ==========================================================================
-- Row Level Security
-- ==========================================================================
alter table public.profiles           enable row level security;
alter table public.balances           enable row level security;
alter table public.deposits           enable row level security;
alter table public.withdrawals        enable row level security;
alter table public.matches            enable row level security;
alter table public.match_participants enable row level security;
alter table public.screenshots        enable row level security;
alter table public.transactions       enable row level security;
alter table public.notifications      enable row level security;
alter table public.admin_logs         enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- Helper: is a username already taken? (safe, exposes no profile data)
create or replace function public.is_username_taken(p_username text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where lower(username) = lower(p_username)
  );
$$;

-- ---------------------- Profiles ------------------------------------------
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------- Balances ------------------------------------------
-- Balance mutations happen ONLY via security-definer RPC functions.
create policy "balances_select_own_or_admin"
  on public.balances for select
  using (auth.uid() = user_id or public.is_admin());

-- ---------------------- Deposits ------------------------------------------
create policy "deposits_select_own_or_admin"
  on public.deposits for select
  using (auth.uid() = user_id or public.is_admin());

create policy "deposits_insert_own"
  on public.deposits for insert
  with check (auth.uid() = user_id);

create policy "deposits_admin_update"
  on public.deposits for update
  using (public.is_admin());

-- ---------------------- Withdrawals ---------------------------------------
create policy "withdrawals_select_own_or_admin"
  on public.withdrawals for select
  using (auth.uid() = user_id or public.is_admin());

create policy "withdrawals_insert_own"
  on public.withdrawals for insert
  with check (auth.uid() = user_id);

create policy "withdrawals_admin_update"
  on public.withdrawals for update
  using (public.is_admin());

-- ---------------------- Matches -------------------------------------------
-- Any authenticated user can view a match (needed to find invites / search).
create policy "matches_select_auth"
  on public.matches for select
  using (auth.role() = 'authenticated');

create policy "matches_insert_own"
  on public.matches for insert
  with check (auth.uid() = created_by);

create policy "matches_admin_update"
  on public.matches for update
  using (public.is_admin());

-- Participants may update their own upload status only.
create policy "matches_participant_update_upload"
  on public.matches for update
  using (
    exists (
      select 1 from public.match_participants mp
      where mp.match_id = id and mp.user_id = auth.uid()
    )
  );

-- ---------------------- Match participants --------------------------------
create policy "participants_select_auth"
  on public.match_participants for select
  using (auth.role() = 'authenticated');

create policy "participants_insert_own"
  on public.match_participants for insert
  with check (auth.uid() = user_id);

create policy "participants_admin_update"
  on public.match_participants for update
  using (public.is_admin());

create policy "participants_admin_delete"
  on public.match_participants for delete
  using (public.is_admin());

-- ---------------------- Screenshots ---------------------------------------
create policy "screenshots_select_participants_or_admin"
  on public.screenshots for select
  using (
    public.is_admin() or
    exists (
      select 1 from public.match_participants mp
      where mp.match_id = screenshots.match_id and mp.user_id = auth.uid()
    )
  );

create policy "screenshots_insert_participant"
  on public.screenshots for insert
  with check (
    exists (
      select 1 from public.match_participants mp
      where mp.match_id = screenshots.match_id and mp.user_id = auth.uid()
    )
  );

create policy "screenshots_admin_update"
  on public.screenshots for update
  using (public.is_admin());

create policy "screenshots_admin_delete"
  on public.screenshots for delete
  using (public.is_admin());

-- ---------------------- Transactions --------------------------------------
-- Immutable: only insert (by the app, via RPC/service role) + select.
create policy "transactions_select_own_or_admin"
  on public.transactions for select
  using (auth.uid() = user_id or public.is_admin());

create policy "transactions_insert_service"
  on public.transactions for insert
  with check (auth.uid() = user_id or public.is_admin());

-- ---------------------- Notifications -------------------------------------
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications_insert_service"
  on public.notifications for insert
  with check (auth.uid() = user_id or public.is_admin());

create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id);

-- ---------------------- Admin logs ----------------------------------------
create policy "admin_logs_select_admin"
  on public.admin_logs for select
  using (public.is_admin());

create policy "admin_logs_insert_admin"
  on public.admin_logs for insert
  with check (public.is_admin());

-- ==========================================================================
-- RPC functions - ATOMIC balance operations (double-spend safe)
-- These run with SECURITY DEFINER so they can mutate balances regardless of
-- RLS, but they are the ONLY path that changes money.
-- ==========================================================================

-- Move `amount` from available -> reserved. Throws if insufficient.
create or replace function public.reserve_stake(p_user uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_balance numeric;
begin
  select available into v_balance from public.balances where user_id = p_user for update;
  if v_balance is null then
    raise exception 'NO_BALANCE_ROW';
  end if;
  if v_balance < p_amount then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;
  update public.balances
     set available = available - p_amount,
         reserved  = reserved + p_amount,
         updated_at = now()
   where user_id = p_user;
end;
$$;

-- Move `amount` from reserved -> available (e.g. match cancelled).
create or replace function public.release_stake(p_user uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_reserved numeric;
begin
  select reserved into v_reserved from public.balances where user_id = p_user for update;
  if v_reserved is null then
    raise exception 'NO_BALANCE_ROW';
  end if;
  if v_reserved < p_amount then
    raise exception 'INSUFFICIENT_RESERVED';
  end if;
  update public.balances
     set reserved  = reserved - p_amount,
         available = available + p_amount,
         updated_at = now()
   where user_id = p_user;
end;
$$;

-- Add money to available (deposit approval, winner payout).
create or replace function public.credit_balance(p_user uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.balances (user_id, available, reserved, updated_at)
  values (p_user, p_amount, 0, now())
  on conflict (user_id)
  do update set available = public.balances.available + p_amount,
                updated_at = now();
end;
$$;

-- Permanently consume reserved funds (platform fee + winner payout edge).
create or replace function public.consume_reserved(p_user uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_reserved numeric;
begin
  select reserved into v_reserved from public.balances where user_id = p_user for update;
  if v_reserved is null then
    raise exception 'NO_BALANCE_ROW';
  end if;
  if v_reserved < p_amount then
    raise exception 'INSUFFICIENT_RESERVED';
  end if;
  update public.balances
     set reserved  = reserved - p_amount,
         updated_at = now()
   where user_id = p_user;
end;
$$;

-- Subtract money from available (used when an admin approves a withdrawal).
create or replace function public.debit_balance(p_user uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_available numeric;
begin
  select available into v_available from public.balances where user_id = p_user for update;
  if v_available is null then
    raise exception 'NO_BALANCE_ROW';
  end if;
  if v_available < p_amount then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;
  update public.balances
     set available  = available - p_amount,
         updated_at = now()
   where user_id = p_user;
end;
$$;

-- ==========================================================================
-- Seed: promote a user to admin by email (replace with a real email).
-- ==========================================================================
-- update public.profiles set is_admin = true
-- where email = 'admin@p2pgamer.com';
