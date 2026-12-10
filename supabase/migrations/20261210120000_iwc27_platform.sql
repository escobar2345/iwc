-- IWC27 platform schema. Settings live in editions so IWC28 does not need a code change.
-- Payments never store card numbers. Votes are credited only from a verified payment row.
-- Run after the earlier migration, or on a fresh project. It does not delete the old tables.

create table if not exists public.editions (
  id text primary key,
  code text not null unique,
  product text not null,
  theme text not null,
  competition_date date not null,
  eligibility text not null,
  fee_naira int not null,
  registration_opens date,
  registration_closes date,
  registration_open boolean not null default false,
  voting_open boolean not null default false,
  voting_opens timestamptz,
  voting_closes timestamptz,
  results_published boolean not null default false,
  judge_weight numeric not null,
  vote_weight numeric not null,
  vote_unit_price int not null,
  vote_method text not null check (vote_method in ('leader', 'pool')),
  show_vote_counts boolean not null default true,
  judging_locked boolean not null default false,
  contact_email text not null default '',
  prizes jsonb not null default '[]'::jsonb,
  constraint weights_sum check (abs(judge_weight + vote_weight - 1) < 0.001)
);

insert into public.editions (
  id, code, product, theme, competition_date, eligibility, fee_naira,
  registration_opens, registration_closes, registration_open,
  judge_weight, vote_weight, vote_unit_price, vote_method, prizes
) values (
  'iwc27', 'IWC27', 'Inter-Tertiary Writing Competition', 'Ink and Infinity', '2027-02-12',
  'Students of tertiary institutions in Nigeria', 3000,
  '2026-08-03', '2026-10-03', true,
  0.60, 0.40, 100, 'leader',
  '[{"id":"grand","label":"Grand prize","amount":300000},{"id":"first","label":"1st position","amount":150000},{"id":"second","label":"2nd position","amount":50000},{"id":"best","label":"Best Contestant of the Year","amount":null},{"id":"ambassador","label":"Ambassador awards","amount":null}]'::jsonb
) on conflict (id) do nothing;

create table if not exists public.iwc_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null default 'contestant' check (role in ('voter', 'contestant', 'judge', 'admin')),
  full_name text not null default '',
  phone text not null default '',
  institution text not null default '',
  department text not null default '',
  level text not null default '',
  state text not null default '',
  bio text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.iwc_contestants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.iwc_profiles (id) on delete cascade,
  edition_id text not null references public.editions (id),
  code text not null unique,
  category text not null check (category in ('poetry', 'essay', 'fiction', 'nonfiction')),
  title text not null,
  body text not null,
  status text not null default 'payment_pending',
  is_public boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.iwc_payments (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  user_id uuid,
  contestant_id uuid references public.iwc_contestants (id),
  kind text not null check (kind in ('registration', 'voting')),
  amount int not null,
  units int not null default 0,
  status text not null check (status in ('pending', 'successful', 'failed', 'abandoned', 'reversed')),
  provider text not null,
  buyer_email text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.iwc_votes (
  id uuid primary key default gen_random_uuid(),
  contestant_id uuid not null references public.iwc_contestants (id),
  payment_id uuid references public.iwc_payments (id),
  units int not null,
  status text not null default 'credited',
  removed boolean not null default false,
  removal_reason text,
  adjustment boolean not null default false,
  reason text,
  ref text,
  created_at timestamptz not null default now()
);

create unique index if not exists iwc_votes_one_payment on public.iwc_votes (payment_id) where payment_id is not null;

create table if not exists public.iwc_rubric (
  edition_id text not null references public.editions (id),
  key text not null,
  label text not null,
  max_points int not null,
  primary key (edition_id, key)
);

insert into public.iwc_rubric (edition_id, key, label, max_points) values
  ('iwc27', 'craft', 'Craft', 25),
  ('iwc27', 'ideas', 'Ideas', 25),
  ('iwc27', 'language', 'Language', 25),
  ('iwc27', 'theme', 'Engagement with the theme', 25)
on conflict do nothing;

create table if not exists public.iwc_scores (
  id uuid primary key default gen_random_uuid(),
  contestant_id uuid not null references public.iwc_contestants (id),
  judge_id uuid not null references public.iwc_profiles (id),
  marks jsonb not null,
  comment text not null default '',
  conflict boolean not null default false,
  finalised boolean not null default false,
  voided boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (contestant_id, judge_id)
);

create table if not exists public.iwc_certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.iwc_profiles (id),
  name text not null,
  award text not null,
  edition text not null,
  revoked boolean not null default false,
  issued_at timestamptz not null default now()
);

create table if not exists public.iwc_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  detail text not null default '',
  at timestamptz not null default now()
);

alter table public.editions enable row level security;
alter table public.iwc_profiles enable row level security;
alter table public.iwc_contestants enable row level security;
alter table public.iwc_payments enable row level security;
alter table public.iwc_votes enable row level security;
alter table public.iwc_scores enable row level security;
alter table public.iwc_certificates enable row level security;
alter table public.iwc_audit enable row level security;
alter table public.iwc_rubric enable row level security;

create or replace function public.iwc_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.iwc_profiles where id = auth.uid() and role = 'admin')
$$;

drop policy if exists editions_read on public.editions;
create policy editions_read on public.editions for select to anon, authenticated using (true);
drop policy if exists editions_admin on public.editions;
create policy editions_admin on public.editions for update to authenticated using (public.iwc_is_admin()) with check (public.iwc_is_admin());

drop policy if exists profiles_self on public.iwc_profiles;
create policy profiles_self on public.iwc_profiles for select to authenticated
  using (id = auth.uid() or public.iwc_is_admin());

drop policy if exists contestants_public on public.iwc_contestants;
create policy contestants_public on public.iwc_contestants for select to anon, authenticated
  using (is_public or user_id = auth.uid() or public.iwc_is_admin() or exists (
    select 1 from public.iwc_profiles p where p.id = auth.uid() and p.role = 'judge'
  ));

drop policy if exists payments_own on public.iwc_payments;
create policy payments_own on public.iwc_payments for select to authenticated
  using (user_id = auth.uid() or public.iwc_is_admin());

drop policy if exists votes_admin on public.iwc_votes;
create policy votes_admin on public.iwc_votes for select to authenticated
  using (public.iwc_is_admin());

drop policy if exists scores_own on public.iwc_scores;
create policy scores_own on public.iwc_scores for select to authenticated
  using (judge_id = auth.uid() or public.iwc_is_admin());

drop policy if exists certs_public on public.iwc_certificates;
create policy certs_public on public.iwc_certificates for select to anon, authenticated
  using (revoked = false or user_id = auth.uid() or public.iwc_is_admin());

drop policy if exists audit_admin on public.iwc_audit;
create policy audit_admin on public.iwc_audit for select to authenticated using (public.iwc_is_admin());

drop policy if exists rubric_read on public.iwc_rubric;
create policy rubric_read on public.iwc_rubric for select to anon, authenticated using (true);

revoke insert, update, delete on public.iwc_votes from anon, authenticated;
revoke insert, update, delete on public.iwc_payments from anon, authenticated;

-- Credits votes only when a successful payment with the same ref does not already have a vote.
create or replace function public.credit_vote_payment(p_ref text, p_contestant uuid, p_units int, p_amount int, p_email text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  existing public.iwc_payments;
begin
  if not exists (select 1 from public.editions e where e.id = 'iwc27' and e.voting_open) then
    raise exception 'Voting is closed.';
  end if;
  select * into existing from public.iwc_payments where ref = p_ref;
  if existing.id is not null then
    return jsonb_build_object('duplicate', true, 'ref', p_ref);
  end if;
  insert into public.iwc_payments (ref, contestant_id, kind, amount, units, status, provider, buyer_email, paid_at)
  values (p_ref, p_contestant, 'voting', p_amount, p_units, 'successful', 'paystack', p_email, now());
  insert into public.iwc_votes (contestant_id, payment_id, units, status, ref)
  select p_contestant, id, p_units, 'credited', p_ref from public.iwc_payments where ref = p_ref;
  return jsonb_build_object('duplicate', false, 'ref', p_ref);
end;
$$;

revoke all on function public.credit_vote_payment(text, uuid, integer, integer, text) from public, anon, authenticated;
grant execute on function public.credit_vote_payment(text, uuid, integer, integer, text) to service_role;
