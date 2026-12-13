-- IWC27 complete schema. Safe on a fresh database and after the earlier IWC27 tables.
-- Votes and registration payments are written only by security-definer functions.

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

alter table public.editions add column if not exists submissions_open boolean not null default true;

insert into public.editions (
  id, code, product, theme, competition_date, eligibility, fee_naira,
  registration_opens, registration_closes, registration_open, submissions_open, voting_open,
  judge_weight, vote_weight, vote_unit_price, vote_method, contact_email, prizes
) values (
  'iwc27', 'IWC27', 'Inter-Tertiary Writing Competition', 'Ink and Infinity', '2027-02-12',
  'Students of tertiary institutions in Nigeria', 3000,
  '2026-08-03', '2026-10-03', true, true, true,
  0.60, 0.40, 100, 'leader', 'hello@iwc.example', -- keep in sync with CONTACT_EMAIL in src/content/edition.js
  '[{"id":"grand","label":"Grand prize","amount":300000},{"id":"first","label":"1st position","amount":150000},{"id":"second","label":"2nd position","amount":50000},{"id":"best","label":"Best Contestant of the Year","amount":null,"note":"Award and recognition"},{"id":"ambassador","label":"Ambassador awards","amount":null,"note":"Award and recognition"}]'::jsonb
) on conflict (id) do update set
  submissions_open = excluded.submissions_open,
  voting_open = excluded.voting_open
where public.editions.voting_open = false and public.editions.submissions_open = true;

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
alter table public.iwc_profiles add column if not exists date_of_birth date;
alter table public.iwc_profiles add column if not exists guardian_name text not null default '';
alter table public.iwc_profiles add column if not exists guardian_phone text not null default '';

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

create sequence if not exists public.iwc_contestant_seq;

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

create table if not exists public.iwc_vote_totals (
  contestant_id uuid primary key references public.iwc_contestants (id) on delete cascade,
  units int not null default 0
);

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

create table if not exists public.iwc_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.iwc_news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text not null,
  status text not null default 'published',
  published_at timestamptz not null default now()
);
insert into public.iwc_news (slug, title, body) values (
  'iwc27-opens',
  'IWC27 opens under Ink and Infinity',
  'Registration for students of Nigerian tertiary institutions runs from 3 August to 3 October 2026. The competition date is 12 February 2027. The fee is ₦3,000.'
) on conflict (slug) do nothing;

create table if not exists public.iwc_faqs (
  id uuid primary key default gen_random_uuid(),
  sort int not null default 0,
  q text not null,
  a text not null
);
insert into public.iwc_faqs (sort, q, a)
select * from (values
  (1, 'Who can enter?', 'Students of tertiary institutions in Nigeria. Writers must be at least 16. Ages 16 and 17 need a guardian.'),
  (2, 'What does it cost?', 'The registration fee is ₦3,000.'),
  (3, 'How are winners chosen?', 'Judges count for 60 percent. Paid public votes count for 40 percent.')
) as v(sort, q, a)
where not exists (select 1 from public.iwc_faqs);

create table if not exists public.iwc_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  note text not null
);
insert into public.iwc_partners (name, note) values (
  'Opolo', 'Named on the hall banner at the previous edition, Rivers State University.'
) on conflict (name) do nothing;

create table if not exists public.iwc_pages (
  key text primary key,
  body text not null default ''
);

create or replace function public.iwc_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.iwc_profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.iwc_is_judge()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.iwc_profiles where id = auth.uid() and role in ('judge', 'admin'))
$$;

create or replace function public.iwc_refresh_total(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.iwc_vote_totals (contestant_id, units)
  values (
    p_id,
    coalesce((select sum(units) from public.iwc_votes where contestant_id = p_id and status = 'credited' and not removed), 0)
  )
  on conflict (contestant_id) do update set units = excluded.units;
end $$;

create or replace function public.iwc_votes_total_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.iwc_refresh_total(coalesce(new.contestant_id, old.contestant_id));
  return null;
end $$;

drop trigger if exists iwc_votes_total on public.iwc_votes;
create trigger iwc_votes_total after insert or update or delete on public.iwc_votes
for each row execute function public.iwc_votes_total_trigger();

create or replace function public.iwc_on_signup()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  dob date := nullif(meta->>'date_of_birth', '')::date;
  years int;
  new_code text;
  cid uuid;
begin
  if meta->>'title' is null or meta->>'title' = '' then
    insert into public.iwc_profiles (id, email, role, full_name)
    values (new.id, new.email, 'voter', coalesce(meta->>'full_name', new.email))
    on conflict (id) do nothing;
    return new;
  end if;
  if dob is null then raise exception 'Enter your date of birth.'; end if;
  years := date_part('year', age(current_date, dob))::int;
  if years < 16 then raise exception 'Writers must be at least 16.'; end if;
  if years < 18 and (coalesce(meta->>'guardian_name', '') = '' or meta->>'guardian_consent' is distinct from 'true') then
    raise exception 'A parent or guardian must consent.';
  end if;
  if coalesce(meta->>'accept_rules', '') is distinct from 'true' then
    raise exception 'Accept the rules and the privacy notice.';
  end if;
  insert into public.iwc_profiles (id, email, role, full_name, phone, institution, department, level, state, bio, date_of_birth, guardian_name, guardian_phone)
  values (
    new.id, new.email, 'contestant', meta->>'full_name', coalesce(meta->>'phone', ''),
    coalesce(meta->>'institution', ''), coalesce(meta->>'department', ''), coalesce(meta->>'level', ''),
    coalesce(meta->>'state', ''), coalesce(meta->>'bio', ''), dob,
    coalesce(meta->>'guardian_name', ''), coalesce(meta->>'guardian_phone', '')
  );
  new_code := 'IWC27-' || lpad(nextval('public.iwc_contestant_seq')::text, 4, '0');
  insert into public.iwc_contestants (user_id, edition_id, code, category, title, body, status)
  values (new.id, 'iwc27', new_code, meta->>'category', meta->>'title', meta->>'body', 'payment_pending')
  returning id into cid;
  insert into public.iwc_payments (ref, user_id, contestant_id, kind, amount, units, status, provider)
  select 'REG-' || new_code, new.id, cid, 'registration', fee_naira, 0, 'pending', 'paystack' from public.editions where id = 'iwc27';
  return new;
end $$;

drop trigger if exists iwc_on_signup on auth.users;
create trigger iwc_on_signup after insert on auth.users
for each row execute function public.iwc_on_signup();

create or replace function public.iwc_save_entry(p_category text, p_title text, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  row public.iwc_contestants;
  open boolean;
begin
  if auth.uid() is null then raise exception 'Sign in to continue.'; end if;
  select submissions_open into open from public.editions where id = 'iwc27';
  if not open then raise exception 'Submissions are closed.'; end if;
  if p_category not in ('poetry', 'essay', 'fiction', 'nonfiction') then raise exception 'Choose a category.'; end if;
  select * into row from public.iwc_contestants where user_id = auth.uid();
  if row.id is null then raise exception 'Register before you edit an entry.'; end if;
  if row.status in ('published', 'disqualified', 'withdrawn') then raise exception 'This entry is locked.'; end if;
  update public.iwc_contestants
    set category = p_category, title = p_title, body = p_body,
        status = case when status = 'payment_pending' then status else 'submitted' end,
        is_public = false
    where id = row.id
    returning * into row;
  return to_jsonb(row);
end $$;

create or replace function public.iwc_prepare_checkout(p_user uuid, p_kind text, p_ref text, p_contestant uuid, p_units int, p_email text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pay public.iwc_payments;
  fee int;
  price int;
begin
  select fee_naira, vote_unit_price into fee, price from public.editions where id = 'iwc27';
  if p_kind = 'registration' then
    if p_user is null then raise exception 'Sign in to pay the registration fee.'; end if;
    select * into pay from public.iwc_payments
      where user_id = p_user and kind = 'registration' and status = 'pending'
      order by created_at desc limit 1;
    if pay.id is null then raise exception 'No registration payment is waiting.'; end if;
    update public.iwc_payments set ref = p_ref, provider = 'paystack' where id = pay.id;
    return jsonb_build_object(
      'reference', p_ref, 'contestant_id', pay.contestant_id,
      'amount_kobo', fee * 100, 'units', 0, 'kind', 'registration'
    );
  end if;
  if p_units < 1 or p_units > 200 then raise exception 'Choose between 1 and 200 votes.'; end if;
  if not exists (
    select 1 from public.iwc_contestants c where c.id = p_contestant and c.is_public and c.status = 'published'
  ) then
    raise exception 'This contestant is not open for votes.';
  end if;
  insert into public.iwc_payments (ref, user_id, contestant_id, kind, amount, units, status, provider, buyer_email)
  values (p_ref, p_user, p_contestant, 'voting', p_units * price, p_units, 'pending', 'paystack', p_email);
  return jsonb_build_object(
    'reference', p_ref, 'contestant_id', p_contestant,
    'amount_kobo', p_units * price * 100, 'units', p_units, 'kind', 'voting'
  );
end $$;

drop function if exists public.iwc_confirm_registration(text);
create or replace function public.iwc_confirm_registration(p_ref text, p_amount_kobo int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pay public.iwc_payments;
  fee int;
begin
  select fee_naira into fee from public.editions where id = 'iwc27';
  if p_amount_kobo is distinct from fee * 100 then
    raise exception 'Amount does not match the registration fee.';
  end if;
  select * into pay from public.iwc_payments where ref = p_ref and kind = 'registration';
  if pay.id is null then raise exception 'Payment not found.'; end if;
  if pay.status = 'successful' then
    return jsonb_build_object('duplicate', true, 'ref', p_ref);
  end if;
  update public.iwc_payments set status = 'successful', paid_at = now(), provider = 'paystack' where id = pay.id;
  update public.iwc_contestants set status = 'submitted', paid_at = now() where id = pay.contestant_id;
  insert into public.iwc_audit (action, detail) values ('payment.registration', p_ref);
  return jsonb_build_object('duplicate', false, 'ref', p_ref);
end $$;

create or replace function public.credit_vote_payment(p_ref text, p_contestant uuid, p_units int, p_amount int, p_email text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  existing public.iwc_payments;
begin
  if not exists (select 1 from public.editions e where e.id = 'iwc27' and e.voting_open) then
    raise exception 'Voting is closed.';
  end if;
  if not exists (select 1 from public.iwc_contestants c where c.id = p_contestant and c.is_public and c.status = 'published') then
    raise exception 'This contestant is not open for votes.';
  end if;
  if p_amount is distinct from p_units * (select vote_unit_price from public.editions where id = 'iwc27') then
    raise exception 'Amount does not match the vote price.';
  end if;
  select * into existing from public.iwc_payments where ref = p_ref;
  if existing.id is not null and existing.status = 'successful' then
    return jsonb_build_object('duplicate', true, 'ref', p_ref);
  end if;
  if existing.id is null then
    insert into public.iwc_payments (ref, contestant_id, kind, amount, units, status, provider, buyer_email, paid_at)
    values (p_ref, p_contestant, 'voting', p_amount, p_units, 'successful', 'paystack', p_email, now());
  else
    update public.iwc_payments set status = 'successful', paid_at = now(), amount = p_amount, units = p_units where id = existing.id;
  end if;
  insert into public.iwc_votes (contestant_id, payment_id, units, status, ref)
  select p_contestant, id, p_units, 'credited', p_ref from public.iwc_payments where ref = p_ref
  on conflict do nothing;
  return jsonb_build_object('duplicate', false, 'ref', p_ref);
end $$;

create or replace function public.iwc_save_score(p_contestant uuid, p_marks jsonb, p_comment text, p_conflict boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  row public.iwc_scores;
begin
  if not public.iwc_is_judge() then raise exception 'Judges only.'; end if;
  insert into public.iwc_scores (contestant_id, judge_id, marks, comment, conflict)
  values (p_contestant, auth.uid(), p_marks, coalesce(p_comment, ''), coalesce(p_conflict, false))
  on conflict (contestant_id, judge_id) do update
    set marks = excluded.marks, comment = excluded.comment, conflict = excluded.conflict, updated_at = now()
    where public.iwc_scores.finalised = false
  returning * into row;
  if row.id is null then raise exception 'This score is final.'; end if;
  return to_jsonb(row);
end $$;

create or replace function public.iwc_finalise_scores()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.iwc_is_judge() then raise exception 'Judges only.'; end if;
  update public.iwc_scores set finalised = true where judge_id = auth.uid() and not voided;
  insert into public.iwc_audit (actor_id, action, detail) values (auth.uid(), 'score.finalise', '');
end $$;

create or replace function public.iwc_set_status(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  row public.iwc_contestants;
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  if p_status = 'published' and not exists (select 1 from public.iwc_contestants where id = p_id and paid_at is not null) then
    raise exception 'Publish only after a verified payment.';
  end if;
  update public.iwc_contestants
    set status = p_status, is_public = (p_status = 'published')
    where id = p_id
    returning * into row;
  insert into public.iwc_audit (actor_id, action, detail) values (auth.uid(), 'contestant.status', row.code || ' → ' || p_status);
  return to_jsonb(row);
end $$;

create or replace function public.iwc_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  if p_role not in ('voter', 'contestant', 'judge', 'admin') then raise exception 'Unknown role.'; end if;
  update public.iwc_profiles set role = p_role where id = p_user;
end $$;

create or replace function public.iwc_update_edition(p_patch jsonb)
returns public.editions language plpgsql security definer set search_path = public as $$
declare
  row public.editions;
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  update public.editions set
    theme = coalesce(p_patch->>'theme', theme),
    fee_naira = coalesce((p_patch->>'feeNaira')::int, fee_naira),
    vote_unit_price = coalesce((p_patch->>'voteUnitPrice')::int, vote_unit_price),
    vote_method = coalesce(p_patch->>'voteMethod', vote_method),
    judge_weight = coalesce((p_patch->>'judgeWeight')::numeric, judge_weight),
    vote_weight = coalesce((p_patch->>'voteWeight')::numeric, vote_weight),
    registration_open = coalesce((p_patch->>'registrationOpen')::boolean, registration_open),
    submissions_open = coalesce((p_patch->>'submissionsOpen')::boolean, submissions_open),
    voting_open = coalesce((p_patch->>'votingOpen')::boolean, voting_open),
    results_published = coalesce((p_patch->>'resultsPublished')::boolean, results_published),
    show_vote_counts = coalesce((p_patch->>'showVoteCounts')::boolean, show_vote_counts),
    contact_email = coalesce(p_patch->>'contactEmail', contact_email),
    prizes = coalesce(p_patch->'prizes', prizes)
  where id = 'iwc27'
  returning * into row;
  if abs(row.judge_weight + row.vote_weight - 1) > 0.001 then
    raise exception 'Judge and vote weights must add up to 1.';
  end if;
  insert into public.iwc_audit (actor_id, action, detail) values (auth.uid(), 'edition.update', row.code);
  return row;
end $$;

create or replace function public.iwc_set_rubric(p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  item jsonb;
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  delete from public.iwc_rubric where edition_id = 'iwc27';
  for item in select * from jsonb_array_elements(p_rows) loop
    insert into public.iwc_rubric (edition_id, key, label, max_points)
    values ('iwc27', item->>'key', item->>'label', (item->>'max')::int);
  end loop;
  return (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'label', label, 'max', max_points)), '[]'::jsonb) from public.iwc_rubric where edition_id = 'iwc27');
end $$;

create or replace function public.iwc_adjust_votes(p_contestant uuid, p_units int, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'A vote adjustment needs a reason.'; end if;
  insert into public.iwc_votes (contestant_id, units, status, adjustment, reason, ref)
  values (p_contestant, p_units, 'credited', true, p_reason, 'ADJ-' || substr(gen_random_uuid()::text, 1, 8));
end $$;

create or replace function public.iwc_remove_vote(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  update public.iwc_votes set removed = true, removal_reason = p_reason where id = p_id;
end $$;

create or replace function public.iwc_issue_certificate(p_user uuid, p_award text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  person public.iwc_profiles;
  code text;
  row public.iwc_certificates;
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  select * into person from public.iwc_profiles where id = p_user;
  code := 'IWC27-CERT-' || upper(substr(gen_random_uuid()::text, 1, 6));
  insert into public.iwc_certificates (code, user_id, name, award, edition)
  values (code, p_user, person.full_name, p_award, 'IWC27')
  returning * into row;
  return to_jsonb(row);
end $$;

create or replace function public.iwc_verify_certificate(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', code, 'name', name, 'award', award, 'edition', edition, 'issuedAt', issued_at)
  from public.iwc_certificates
  where lower(code) = lower(p_code) and not revoked
$$;

create or replace function public.iwc_send_message(p_name text, p_email text, p_message text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  row public.iwc_messages;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Enter your name.'; end if;
  if length(trim(coalesce(p_message, ''))) < 8 then raise exception 'Write a short message.'; end if;
  insert into public.iwc_messages (name, email, message) values (trim(p_name), trim(p_email), trim(p_message))
  returning * into row;
  return to_jsonb(row);
end $$;

create or replace function public.iwc_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'writers', (select count(*) from public.iwc_profiles where role = 'contestant'),
    'entries', (select count(*) from public.iwc_contestants where is_public),
    'votes', coalesce((select sum(units) from public.iwc_vote_totals), 0),
    'paid', (select count(*) from public.iwc_contestants where paid_at is not null),
    'pending', (select count(*) from public.iwc_contestants where status = 'submitted')
  )
$$;

create or replace function public.iwc_list_public()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.vote_units desc), '[]'::jsonb) from (
    select c.id, c.user_id, c.code, c.category, c.title, c.body, c.status, c.is_public, c.paid_at, c.created_at,
      p.full_name, p.institution, p.state, p.department, p.level, p.bio,
      coalesce(tot.units, 0) as vote_units
    from public.iwc_contestants c
    join public.iwc_profiles p on p.id = c.user_id
    left join public.iwc_vote_totals tot on tot.contestant_id = c.id
    where c.is_public
  ) t
$$;

create or replace function public.iwc_get_contestant(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  row jsonb;
  owner uuid;
  visible boolean;
begin
  select to_jsonb(t), t.user_id, t.is_public into row, owner, visible from (
    select c.id, c.user_id, c.code, c.category, c.title, c.body, c.status, c.is_public, c.paid_at, c.created_at,
      p.full_name, p.institution, p.state, p.department, p.level, p.bio,
      coalesce(tot.units, 0) as vote_units
    from public.iwc_contestants c
    join public.iwc_profiles p on p.id = c.user_id
    left join public.iwc_vote_totals tot on tot.contestant_id = c.id
    where lower(c.code) = lower(p_code)
  ) t;
  if row is null then return null; end if;
  if not visible and auth.uid() is distinct from owner and not public.iwc_is_admin() and not public.iwc_is_judge() then
    return null;
  end if;
  return row;
end $$;

create or replace function public.iwc_dashboard()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  person public.iwc_profiles;
begin
  if auth.uid() is null then raise exception 'Sign in to continue.'; end if;
  select * into person from public.iwc_profiles where id = auth.uid();
  return jsonb_build_object(
    'profile', jsonb_build_object('id', person.id, 'email', person.email, 'role', person.role, 'fullName', person.full_name, 'institution', person.institution, 'state', person.state),
    'contestant', public.iwc_get_contestant((select code from public.iwc_contestants where user_id = auth.uid())),
    'payments', coalesce((select jsonb_agg(to_jsonb(p)) from public.iwc_payments p where p.user_id = auth.uid()), '[]'::jsonb),
    'certificates', coalesce((select jsonb_agg(jsonb_build_object('code', c.code, 'award', c.award)) from public.iwc_certificates c where c.user_id = auth.uid() and not c.revoked), '[]'::jsonb),
    'edition', (select to_jsonb(e) from public.editions e where e.id = 'iwc27')
  );
end $$;

create or replace function public.iwc_judge_queue()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.iwc_is_judge() then raise exception 'Judges only.'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t) || jsonb_build_object('my_score', (
      select to_jsonb(s) from public.iwc_scores s
      where s.contestant_id = t.id and s.judge_id = auth.uid() and not s.voided
    )))
    from (
      select c.id, c.user_id, c.code, c.category, c.title, c.body, c.status, c.is_public, p.full_name
      from public.iwc_contestants c
      join public.iwc_profiles p on p.id = c.user_id
      where c.status in ('submitted', 'under_review', 'approved', 'published')
    ) t
  ), '[]'::jsonb);
end $$;

create or replace function public.iwc_admin_people()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.iwc_is_admin() then raise exception 'Admins only.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'email', p.email, 'role', p.role, 'fullName', p.full_name, 'institution', p.institution,
      'contestant', (select to_jsonb(c) from public.iwc_contestants c where c.user_id = p.id)
    ))
    from public.iwc_profiles p
  ), '[]'::jsonb);
end $$;

create or replace function public.iwc_results(p_preview boolean)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  published boolean;
begin
  select results_published into published from public.editions where id = 'iwc27';
  if not published and not (p_preview and public.iwc_is_admin()) then
    return jsonb_build_object('published', false, 'rows', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'published', published,
    'method', (select vote_method from public.editions where id = 'iwc27'),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'code', c.code, 'title', c.title, 'category', c.category,
        'fullName', p.full_name, 'voteUnits', coalesce(t.units, 0), 'public', c.is_public
      ) order by coalesce(t.units, 0) desc)
      from public.iwc_contestants c
      join public.iwc_profiles p on p.id = c.user_id
      left join public.iwc_vote_totals t on t.contestant_id = c.id
      where c.is_public
    ), '[]'::jsonb)
  );
end $$;

alter table public.editions enable row level security;
alter table public.iwc_profiles enable row level security;
alter table public.iwc_contestants enable row level security;
alter table public.iwc_payments enable row level security;
alter table public.iwc_votes enable row level security;
alter table public.iwc_vote_totals enable row level security;
alter table public.iwc_scores enable row level security;
alter table public.iwc_certificates enable row level security;
alter table public.iwc_audit enable row level security;
alter table public.iwc_rubric enable row level security;
alter table public.iwc_messages enable row level security;
alter table public.iwc_news enable row level security;
alter table public.iwc_faqs enable row level security;
alter table public.iwc_partners enable row level security;
alter table public.iwc_pages enable row level security;

drop policy if exists editions_read on public.editions;
create policy editions_read on public.editions for select to anon, authenticated using (true);
drop policy if exists totals_read on public.iwc_vote_totals;
create policy totals_read on public.iwc_vote_totals for select to anon, authenticated using (true);
drop policy if exists profiles_self on public.iwc_profiles;
create policy profiles_self on public.iwc_profiles for select to authenticated
  using (id = auth.uid() or public.iwc_is_admin());
drop policy if exists contestants_public on public.iwc_contestants;
create policy contestants_public on public.iwc_contestants for select to anon, authenticated
  using (is_public or user_id = auth.uid() or public.iwc_is_admin() or public.iwc_is_judge());
drop policy if exists payments_own on public.iwc_payments;
create policy payments_own on public.iwc_payments for select to authenticated
  using (user_id = auth.uid() or public.iwc_is_admin());
drop policy if exists votes_admin on public.iwc_votes;
create policy votes_admin on public.iwc_votes for select to authenticated using (public.iwc_is_admin());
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
drop policy if exists messages_admin on public.iwc_messages;
create policy messages_admin on public.iwc_messages for select to authenticated using (public.iwc_is_admin());
drop policy if exists news_read on public.iwc_news;
create policy news_read on public.iwc_news for select to anon, authenticated using (status = 'published' or public.iwc_is_admin());
drop policy if exists news_admin on public.iwc_news;
create policy news_admin on public.iwc_news for insert to authenticated with check (public.iwc_is_admin());
drop policy if exists faqs_read on public.iwc_faqs;
create policy faqs_read on public.iwc_faqs for select to anon, authenticated using (true);
drop policy if exists partners_read on public.iwc_partners;
create policy partners_read on public.iwc_partners for select to anon, authenticated using (true);
drop policy if exists pages_read on public.iwc_pages;
create policy pages_read on public.iwc_pages for select to anon, authenticated using (true);
drop policy if exists pages_admin on public.iwc_pages;
create policy pages_admin on public.iwc_pages for all to authenticated using (public.iwc_is_admin()) with check (public.iwc_is_admin());

revoke insert, update, delete on public.iwc_votes from anon, authenticated;
revoke insert, update, delete on public.iwc_payments from anon, authenticated;
revoke all on function public.credit_vote_payment(text, uuid, integer, integer, text) from public, anon, authenticated;
revoke all on function public.iwc_confirm_registration(text, integer) from public, anon, authenticated;
revoke all on function public.iwc_prepare_checkout(uuid, text, text, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.credit_vote_payment(text, uuid, integer, integer, text) to service_role;
grant execute on function public.iwc_confirm_registration(text, integer) to service_role;
grant execute on function public.iwc_prepare_checkout(uuid, text, text, uuid, integer, text) to service_role;
grant execute on function public.iwc_list_public() to anon, authenticated;
grant execute on function public.iwc_get_contestant(text) to anon, authenticated;
grant execute on function public.iwc_stats() to anon, authenticated;
grant execute on function public.iwc_send_message(text, text, text) to anon, authenticated;
grant execute on function public.iwc_verify_certificate(text) to anon, authenticated;
grant execute on function public.iwc_save_entry(text, text, text) to authenticated;
grant execute on function public.iwc_dashboard() to authenticated;
grant execute on function public.iwc_judge_queue() to authenticated;
grant execute on function public.iwc_save_score(uuid, jsonb, text, boolean) to authenticated;
grant execute on function public.iwc_finalise_scores() to authenticated;
grant execute on function public.iwc_results(boolean) to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.iwc_vote_totals;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
