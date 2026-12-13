-- Soltopia referrals (owner 2026-12-13: "you can also earn $topia by sharing the game on x" + "we have supabase").
-- No accounts yet: a player is a random device id, a referrer is a share code plus a secret claim token
-- (only its SHA-256 hash is stored). The server pays a referrer once per friend who joins through their
-- link AND clears a first mission, at most 5 friends a day. Only the server (service role) touches these.

create table if not exists referrers (
  code        text primary key check (code ~ '^[a-z0-9]{4,12}$'),
  token_hash  text not null,
  created_at  timestamptz not null default now()
);

create table if not exists referrals (
  device      text primary key check (device ~ '^[a-z0-9]{8,32}$'),  -- the friend; one referral per device, ever
  code        text not null references referrers(code),
  joined_at   timestamptz not null default now(),
  claimed_at  timestamptz                                            -- when the referrer's game collected it
);
create index if not exists referrals_code_idx on referrals (code, claimed_at);

alter table referrers enable row level security;   -- no policies: the anon key can't read or write
alter table referrals enable row level security;

-- Register a share code with its token hash. Same code + same hash is a no-op; another hash is refused.
create or replace function referral_register(p_code text, p_token_hash text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into referrers (code, token_hash) values (p_code, p_token_hash) on conflict (code) do nothing;
  return exists (select 1 from referrers where code = p_code and token_hash = p_token_hash);
end $$;

-- A friend's device reports it joined through p_code (after its first cleared mission).
-- Ignored if the device already joined, the code is unknown, or it's the referrer's own code.
create or replace function referral_join(p_device text, p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from referrers where code = p_code) then return false; end if;
  insert into referrals (device, code) values (p_device, p_code) on conflict (device) do nothing;
  return found;
end $$;

-- The referrer collects: marks up to (5 minus today's already-claimed) unclaimed friends as claimed and
-- returns how many, so the game pays that many rewards. Wrong token: 0.
create or replace function referral_claim(p_code text, p_token_hash text) returns integer
language plpgsql security definer set search_path = public as $$
declare left_today integer; n integer;
begin
  if not exists (select 1 from referrers where code = p_code and token_hash = p_token_hash) then return 0; end if;
  select 5 - count(*) into left_today from referrals where code = p_code and claimed_at >= date_trunc('day', now());
  if left_today <= 0 then return 0; end if;
  with picked as (
    select device from referrals where code = p_code and claimed_at is null order by joined_at limit left_today for update skip locked
  )
  update referrals r set claimed_at = now() from picked where r.device = picked.device;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function referral_register(text, text), referral_join(text, text), referral_claim(text, text) from public, anon, authenticated;
