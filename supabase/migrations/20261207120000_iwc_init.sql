-- Inter-Textual Writing Competition (IWC) 2026
-- Run this once in the Supabase SQL editor (or via the Supabase CLI) on a new project.
--
-- Voting rule, enforced here and in src/lib/rules.js:
--   A signed-in reader may vote once per entry, for as many entries as they like.
--   They cannot vote for their own entry.
--   Their email must be confirmed (Supabase sets this automatically when confirmation is off).
--   Disposable inboxes are rejected.
--   At most max_votes_per_10_min votes in any 10-minute window (default 8).
--   A vote the desk removes cannot be cast again.
--   The public count is a column updated only by a trigger, so a writer cannot edit it.
-- Judges' scores are a separate 60% of the result. Votes are 40%.
-- The anon key may be public. Never put the service role key in the website.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  pen_name text not null default '',
  phone text not null default '',
  state text not null default '',
  role text not null default 'voter' check (role in ('voter', 'contestant', 'judge', 'admin')),
  bio text not null default '',
  age int,
  show_full_name boolean not null default false,
  guardian_name text,
  guardian_consent boolean not null default false,
  consent_at timestamptz,
  banned boolean not null default false,
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key check (id = 1),
  registration_open boolean not null default true,
  submissions_open boolean not null default true,
  voting_open boolean not null default true,
  results_published boolean not null default false,
  auto_publish boolean not null default false,
  vote_weight numeric not null default 0.40,
  judge_weight numeric not null default 0.60,
  max_votes_per_10_min int not null default 8,
  require_confirmed_email boolean not null default true
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  public_code text not null unique,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default '',
  category text check (category in ('poem', 'story')),
  body text not null default '',
  excerpt text not null default '',
  inspiration text not null default '',
  word_count int not null default 0,
  line_count int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'published', 'hidden', 'disqualified')),
  vote_count int not null default 0 check (vote_count >= 0),
  author_pen_name text not null default '',
  author_state text not null default '',
  author_public_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz
);

create unique index if not exists entries_one_author on public.entries (author_id);
create index if not exists entries_public_status on public.entries (status, vote_count desc);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  voter_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  user_agent text not null default '',
  client_hint text not null default '',
  ip_hash text,
  ip_bound boolean not null default false,
  removed_at timestamptz,
  removed_by uuid references public.profiles (id),
  removal_reason text
);

-- One row forever per reader per entry, including after an admin removal,
-- so a removed vote cannot be cast again.
create unique index if not exists votes_one_per_entry on public.votes (entry_id, voter_id);
create index if not exists votes_voter_time on public.votes (voter_id, created_at desc);
create index if not exists votes_hint on public.votes (client_hint);

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  judge_id uuid not null references public.profiles (id) on delete cascade,
  craft int not null check (craft between 1 and 10),
  originality int not null check (originality between 1 and 10),
  theme int not null check (theme between 1 and 10),
  language int not null check (language between 1 and 10),
  comment text not null default '',
  updated_at timestamptz not null default now(),
  unique (entry_id, judge_id)
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_disposable_email(addr text)
returns boolean
language sql
immutable
as $$
  select lower(split_part(coalesce(addr, ''), '@', 2)) = any (array[
    'mailinator.com', 'guerrillamail.com', 'guerrillamail.info', 'tempmail.com',
    'yopmail.com', '10minutemail.com', 'trashmail.com', 'getnada.com',
    'sharklasers.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com'
  ])
$$;

create or replace function public.word_count(t text)
returns int
language sql
immutable
as $$
  select case
    when trim(coalesce(t, '')) = '' then 0
    else cardinality(regexp_split_to_array(trim(t), '\s+'))
  end
$$;

create or replace function public.line_count(t text)
returns int
language sql
immutable
as $$
  select case
    when trim(coalesce(t, '')) = '' then 0
    else cardinality(regexp_split_to_array(trim(t), E'\n'))
  end
$$;

create or replace function public.entry_problem(p_category text, p_title text, p_body text, p_inspiration text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  words int;
  lines int;
begin
  if length(trim(coalesce(p_title, ''))) < 2 then return 'Give the entry a title.'; end if;
  if length(trim(p_title)) > 120 then return 'Keep the title under 120 characters.'; end if;
  if length(trim(coalesce(p_inspiration, ''))) < 1 then return 'Name the text this piece speaks to.'; end if;
  if length(trim(p_inspiration)) > 160 then return 'Keep that under 160 characters.'; end if;
  if p_category not in ('poem', 'story') then return 'Choose poetry or short story.'; end if;
  if length(coalesce(p_body, '')) > 20000 then return 'This is longer than the form can hold.'; end if;
  words := public.word_count(p_body);
  lines := public.line_count(p_body);
  if p_category = 'poem' then
    if words < 20 then return 'A poem needs at least 20 words.'; end if;
    if words > 600 then return 'Poems are limited to 600 words.'; end if;
    if lines > 60 then return 'Poems are limited to 60 lines.'; end if;
  else
    if words < 300 then return 'Short stories need at least 300 words. This one has ' || words || '.'; end if;
    if words > 1500 then return 'Short stories are limited to 1,500 words. This one has ' || words || '.'; end if;
  end if;
  return null;
end;
$$;

create or replace function public.make_public_code()
returns text
language plpgsql
set search_path = public
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
  i int;
  tries int := 0;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.entries where public_code = code);
    tries := tries + 1;
    if tries > 20 then
      raise exception 'Could not generate an entry code';
    end if;
  end loop;
  return code;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_judge()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('judge', 'admin'))
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Vote totals change only while this flag is set, inside the vote trigger.
create or replace function public.protect_entry_counters()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and new.vote_count is distinct from old.vote_count then
    if current_setting('iwc.allow_vote_count', true) is distinct from 'on' then
      new.vote_count := old.vote_count;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.apply_vote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  eid uuid := coalesce(new.entry_id, old.entry_id);
begin
  perform set_config('iwc.allow_vote_count', 'on', true);
  update public.entries e
  set vote_count = (
    select count(*)::int from public.votes v
    where v.entry_id = e.id and v.removed_at is null
  )
  where e.id = eid;
  return null;
end;
$$;

create or replace function public.refresh_entry_authors()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.entries
  set author_pen_name = coalesce(new.pen_name, ''),
      author_state = coalesce(new.state, ''),
      author_public_name = case when new.show_full_name then new.full_name else null end
  where author_id = new.id;
  return new;
end;
$$;

drop trigger if exists profiles_refresh_entries on public.profiles;
create trigger profiles_refresh_entries
after update of pen_name, state, show_full_name, full_name on public.profiles
for each row execute function public.refresh_entry_authors();

drop trigger if exists entries_touch on public.entries;
create trigger entries_touch
before update on public.entries
for each row execute function public.touch_updated_at();

drop trigger if exists entries_protect_counts on public.entries;
create trigger entries_protect_counts
before update on public.entries
for each row execute function public.protect_entry_counters();

drop trigger if exists votes_recount on public.votes;
create trigger votes_recount
after insert or update or delete on public.votes
for each row execute function public.apply_vote_count();

-- ---------------------------------------------------------------------------
-- New accounts
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  as_c boolean := coalesce((meta->>'as_contestant')::boolean, false);
  age int := nullif(meta->>'age', '')::int;
begin
  if public.is_disposable_email(new.email) then
    raise exception 'Use a permanent email address. Temporary inboxes cannot register.';
  end if;

  if as_c then
    if not exists (select 1 from public.settings s where s.id = 1 and s.registration_open) then
      raise exception 'Registration is closed.';
    end if;
    if coalesce((meta->>'accept_rules')::boolean, false) is not true
       or coalesce((meta->>'accept_original')::boolean, false) is not true
       or coalesce((meta->>'accept_public')::boolean, false) is not true then
      raise exception 'Accept the rules, the originality promise, and public display of your entry.';
    end if;
    if age is null or age < 16 or age > 100 then
      raise exception 'You need to be at least 16 to enter.';
    end if;
    if age < 18 and (
      length(trim(coalesce(meta->>'guardian_name', ''))) < 3
      or coalesce((meta->>'guardian_consent')::boolean, false) is not true
    ) then
      raise exception 'Writers under 18 need a parent or guardian to consent.';
    end if;
    if length(trim(coalesce(meta->>'full_name', ''))) < 3 then
      raise exception 'Enter your full name.';
    end if;
    if length(trim(coalesce(meta->>'pen_name', ''))) < 2 then
      raise exception 'Choose a pen name. This is what readers see.';
    end if;
    if length(regexp_replace(coalesce(meta->>'phone', ''), '\D', '', 'g')) < 10 then
      raise exception 'Enter a phone number we can reach, including the country code.';
    end if;
    if length(trim(coalesce(meta->>'state', ''))) < 2 then
      raise exception 'Choose a state.';
    end if;
  end if;

  insert into public.profiles (
    id, email, full_name, pen_name, phone, state, role, bio, age,
    show_full_name, guardian_name, guardian_consent, consent_at
  ) values (
    new.id,
    lower(new.email),
    trim(coalesce(meta->>'full_name', '')),
    trim(coalesce(meta->>'pen_name', '')),
    trim(coalesce(meta->>'phone', '')),
    trim(coalesce(meta->>'state', '')),
    case when as_c then 'contestant' else 'voter' end,
    left(trim(coalesce(meta->>'bio', '')), 280),
    age,
    coalesce((meta->>'show_full_name')::boolean, false),
    nullif(trim(coalesce(meta->>'guardian_name', '')), ''),
    coalesce((meta->>'guardian_consent')::boolean, false),
    case when as_c then now() else null end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Voting
-- ---------------------------------------------------------------------------

create or replace function public.perform_vote(
  p_voter uuid,
  p_entry uuid,
  p_client_hint text,
  p_user_agent text,
  p_ip_hash text,
  p_ip_bound boolean
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entry public.entries;
  v_profile public.profiles;
  v_settings public.settings;
  v_confirmed timestamptz;
  v_existing public.votes;
  v_recent int;
begin
  if p_voter is null then
    raise exception 'Sign in to vote.';
  end if;

  select * into v_settings from public.settings where id = 1;
  select * into v_profile from public.profiles where id = p_voter;
  if v_profile.id is null then
    raise exception 'Sign in to vote.';
  end if;
  if v_profile.banned then
    raise exception 'This account cannot vote. Contact the organisers if that is a mistake.';
  end if;
  if not coalesce(v_settings.voting_open, false) then
    raise exception 'Voting is closed.';
  end if;

  select email_confirmed_at into v_confirmed from auth.users where id = p_voter;
  if coalesce(v_settings.require_confirmed_email, true) and v_confirmed is null then
    raise exception 'Confirm your email before voting. Check your inbox for the link.';
  end if;
  if public.is_disposable_email(v_profile.email) then
    raise exception 'Use a permanent email address to vote.';
  end if;

  select * into v_entry from public.entries where id = p_entry;
  if v_entry.id is null or v_entry.status <> 'published' then
    raise exception 'This entry is not open for votes.';
  end if;
  if v_entry.author_id = p_voter then
    raise exception 'You cannot vote for your own entry.';
  end if;

  select * into v_existing from public.votes where entry_id = p_entry and voter_id = p_voter;
  if v_existing.id is not null and v_existing.removed_at is null then
    raise exception 'You have already voted for this entry.';
  end if;
  if v_existing.id is not null and v_existing.removed_at is not null then
    raise exception 'A previous vote on this entry was removed and cannot be recast.';
  end if;

  select count(*) into v_recent
  from public.votes
  where voter_id = p_voter
    and removed_at is null
    and created_at > now() - interval '10 minutes';
  if v_recent >= coalesce(v_settings.max_votes_per_10_min, 8) then
    raise exception 'Too many votes in a short time. Wait a few minutes and try again.';
  end if;

  insert into public.votes (entry_id, voter_id, user_agent, client_hint, ip_hash, ip_bound)
  values (
    p_entry,
    p_voter,
    left(coalesce(p_user_agent, ''), 300),
    left(coalesce(p_client_hint, ''), 64),
    p_ip_hash,
    coalesce(p_ip_bound, false)
  );

  select vote_count into v_entry.vote_count from public.entries where id = p_entry;
  return jsonb_build_object('entry_id', p_entry, 'vote_count', v_entry.vote_count);
end;
$$;

create or replace function public.cast_vote(
  p_entry_id uuid,
  p_client_hint text,
  p_user_agent text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to vote.';
  end if;
  -- IP is intentionally ignored on this path. Only the edge function can bind one.
  return public.perform_vote(auth.uid(), p_entry_id, p_client_hint, p_user_agent, null, false);
end;
$$;

create or replace function public.cast_vote_as(
  p_voter_id uuid,
  p_entry_id uuid,
  p_client_hint text,
  p_user_agent text,
  p_ip_hash text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'Not allowed.';
  end if;
  return public.perform_vote(p_voter_id, p_entry_id, p_client_hint, p_user_agent, p_ip_hash, true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles, entries, scores
-- ---------------------------------------------------------------------------

create or replace function public.become_contestant(p jsonb)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.profiles;
  v_settings public.settings;
  v_age int := nullif(p->>'age', '')::int;
begin
  select * into v from public.profiles where id = auth.uid();
  if v.id is null then raise exception 'Sign in to continue.'; end if;
  if v.banned then raise exception 'This account is suspended. Contact the organisers.'; end if;
  if v.role in ('judge', 'admin') then raise exception 'This account already has a staff role.'; end if;

  select * into v_settings from public.settings where id = 1;
  if v.role = 'voter' and not v_settings.registration_open then
    raise exception 'Registration is closed.';
  end if;
  if length(trim(coalesce(p->>'full_name', ''))) < 3 then raise exception 'Enter your full name.'; end if;
  if length(trim(coalesce(p->>'pen_name', ''))) < 2 then raise exception 'Choose a pen name. This is what readers see.'; end if;
  if length(regexp_replace(coalesce(p->>'phone', ''), '\D', '', 'g')) < 10 then
    raise exception 'Enter a phone number we can reach, including the country code.';
  end if;
  if length(trim(coalesce(p->>'state', ''))) < 2 then raise exception 'Choose a state.'; end if;
  if v_age is null or v_age < 16 or v_age > 100 then raise exception 'You need to be at least 16 to enter.'; end if;
  if v_age < 18 and (
    length(trim(coalesce(p->>'guardian_name', ''))) < 3
    or coalesce((p->>'guardian_consent')::boolean, false) is not true
  ) then
    raise exception 'Writers under 18 need a parent or guardian to consent.';
  end if;
  if coalesce((p->>'accept_rules')::boolean, false) is not true
     or coalesce((p->>'accept_original')::boolean, false) is not true
     or coalesce((p->>'accept_public')::boolean, false) is not true then
    raise exception 'Accept the rules, the originality promise, and public display of your entry.';
  end if;

  update public.profiles
  set full_name = trim(p->>'full_name'),
      pen_name = trim(p->>'pen_name'),
      phone = trim(coalesce(p->>'phone', '')),
      state = trim(p->>'state'),
      bio = left(trim(coalesce(p->>'bio', '')), 280),
      age = v_age,
      show_full_name = coalesce((p->>'show_full_name')::boolean, false),
      guardian_name = nullif(trim(coalesce(p->>'guardian_name', '')), ''),
      guardian_consent = coalesce((p->>'guardian_consent')::boolean, false),
      consent_at = coalesce(consent_at, now()),
      role = case when role = 'voter' then 'contestant' else role end
  where id = v.id
  returning * into v;
  return v;
end;
$$;

create or replace function public.set_avatar(p_url text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.'; end if;
  if p_url is null or length(p_url) > 500 or p_url !~ '^https://' then
    raise exception 'That photo address is not valid.';
  end if;
  update public.profiles set avatar_url = p_url where id = auth.uid();
  return p_url;
end;
$$;

create or replace function public.save_my_entry(
  p_title text,
  p_category text,
  p_body text,
  p_inspiration text,
  p_submit boolean,
  p_as_draft boolean,
  p_original boolean
) returns public.entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_settings public.settings;
  v_entry public.entries;
  v_problem text;
  v_status text;
  v_flat text;
  v_excerpt text;
  v_category text := nullif(p_category, '');
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.id is null then raise exception 'Sign in to continue.'; end if;
  if v_profile.banned then raise exception 'This account is suspended. Contact the organisers.'; end if;
  if v_profile.role not in ('contestant', 'admin') then
    raise exception 'Register as a contestant before you submit work.';
  end if;
  select * into v_settings from public.settings where id = 1;
  if not v_settings.submissions_open then raise exception 'Submissions are closed.'; end if;

  select * into v_entry from public.entries where author_id = v_profile.id;
  if v_entry.id is not null and v_entry.status in ('published', 'hidden', 'disqualified') then
    raise exception 'This entry is locked. Contact the organisers if you need a correction.';
  end if;

  if coalesce(p_submit, false) then
    if coalesce(p_original, false) is not true then
      raise exception 'Confirm this writing is your own.';
    end if;
    v_problem := public.entry_problem(v_category, p_title, p_body, p_inspiration);
    if v_problem is not null then raise exception '%', v_problem; end if;
    v_status := case when v_settings.auto_publish then 'published' else 'submitted' end;
  else
    if length(coalesce(p_body, '')) > 20000 then raise exception 'This is longer than the form can hold.'; end if;
    if length(trim(coalesce(p_title, ''))) > 120 then raise exception 'Keep the title under 120 characters.'; end if;
    if v_category is not null and v_category not in ('poem', 'story') then
      raise exception 'Choose poetry or short story.';
    end if;
    if coalesce(p_as_draft, false) or v_entry.id is null then
      v_status := 'draft';
    else
      v_status := v_entry.status;
    end if;
  end if;

  v_flat := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g');
  if length(v_flat) <= 180 then v_excerpt := v_flat;
  else v_excerpt := left(v_flat, 180) || '…';
  end if;

  if v_entry.id is null then
    insert into public.entries (
      public_code, author_id, title, category, body, excerpt, inspiration,
      word_count, line_count, status, author_pen_name, author_state, author_public_name, submitted_at
    ) values (
      public.make_public_code(),
      v_profile.id,
      trim(coalesce(p_title, '')),
      v_category,
      coalesce(p_body, ''),
      v_excerpt,
      trim(coalesce(p_inspiration, '')),
      public.word_count(p_body),
      public.line_count(p_body),
      v_status,
      coalesce(v_profile.pen_name, ''),
      coalesce(v_profile.state, ''),
      case when v_profile.show_full_name then v_profile.full_name else null end,
      case when v_status in ('submitted', 'published') then now() else null end
    )
    returning * into v_entry;
  else
    update public.entries
    set title = trim(coalesce(p_title, '')),
        category = v_category,
        body = coalesce(p_body, ''),
        excerpt = v_excerpt,
        inspiration = trim(coalesce(p_inspiration, '')),
        word_count = public.word_count(p_body),
        line_count = public.line_count(p_body),
        status = v_status,
        author_pen_name = coalesce(v_profile.pen_name, ''),
        author_state = coalesce(v_profile.state, ''),
        author_public_name = case when v_profile.show_full_name then v_profile.full_name else null end,
        submitted_at = case
          when v_status in ('submitted', 'published') then coalesce(submitted_at, now())
          else submitted_at
        end
    where id = v_entry.id
    returning * into v_entry;
  end if;
  return v_entry;
end;
$$;

create or replace function public.save_my_score(
  p_entry_id uuid,
  p_craft int,
  p_originality int,
  p_theme int,
  p_language int,
  p_comment text
) returns public.scores
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entry public.entries;
  v_score public.scores;
begin
  if not public.is_judge() then raise exception 'Judges only.'; end if;
  if exists (select 1 from public.settings where id = 1 and results_published) then
    raise exception 'Results are published. Scores are locked.';
  end if;
  select * into v_entry from public.entries where id = p_entry_id;
  if v_entry.id is null or v_entry.status not in ('submitted', 'published') then
    raise exception 'This entry is not open for scoring.';
  end if;
  if p_craft not between 1 and 10 or p_originality not between 1 and 10
     or p_theme not between 1 and 10 or p_language not between 1 and 10 then
    raise exception 'Score each part from 1 to 10.';
  end if;
  if length(coalesce(p_comment, '')) > 800 then
    raise exception 'Keep the note under 800 characters.';
  end if;

  insert into public.scores (entry_id, judge_id, craft, originality, theme, language, comment)
  values (p_entry_id, auth.uid(), p_craft, p_originality, p_theme, p_language, trim(coalesce(p_comment, '')))
  on conflict (entry_id, judge_id) do update
  set craft = excluded.craft,
      originality = excluded.originality,
      theme = excluded.theme,
      language = excluded.language,
      comment = excluded.comment,
      updated_at = now()
  returning * into v_score;
  return v_score;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.profiles;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_role not in ('voter', 'contestant', 'judge', 'admin') then
    raise exception 'Unknown role.';
  end if;
  select * into v from public.profiles where id = p_user;
  if v.id is null then raise exception 'Person not found.'; end if;
  if v.id = auth.uid() and p_role <> 'admin' then
    raise exception 'Ask another admin to change your role.';
  end if;
  if v.role = 'admin' and p_role <> 'admin' and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'Keep at least one admin.';
  end if;
  update public.profiles set role = p_role where id = p_user;
end;
$$;

create or replace function public.admin_set_banned(p_user uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_user = auth.uid() then raise exception 'You cannot suspend your own account.'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'Person not found.';
  end if;
  update public.profiles set banned = coalesce(p_banned, false) where id = p_user;
end;
$$;

create or replace function public.admin_set_entry_status(p_entry uuid, p_status text)
returns public.entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.entries;
  v_problem text;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_status not in ('draft', 'submitted', 'published', 'hidden', 'disqualified') then
    raise exception 'Unknown status.';
  end if;
  select * into v from public.entries where id = p_entry;
  if v.id is null then raise exception 'Entry not found.'; end if;
  if p_status = 'published' then
    v_problem := public.entry_problem(v.category, v.title, v.body, v.inspiration);
    if v_problem is not null then raise exception '%', v_problem; end if;
  end if;
  update public.entries
  set status = p_status,
      submitted_at = case
        when p_status in ('submitted', 'published') then coalesce(submitted_at, now())
        else submitted_at
      end
  where id = p_entry
  returning * into v;
  return v;
end;
$$;

create or replace function public.admin_remove_vote(p_vote uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if length(trim(coalesce(p_reason, ''))) < 1 then raise exception 'Add a reason.'; end if;
  update public.votes
  set removed_at = now(),
      removed_by = auth.uid(),
      removal_reason = left(trim(p_reason), 300)
  where id = p_vote and removed_at is null;
  if not found then raise exception 'Vote not found.'; end if;
end;
$$;

create or replace function public.admin_update_settings(p jsonb)
returns public.settings
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.settings;
  v_vote numeric;
  v_judge numeric;
  v_max int;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  select * into v from public.settings where id = 1;
  v_vote := coalesce((p->>'vote_weight')::numeric, v.vote_weight);
  v_judge := coalesce((p->>'judge_weight')::numeric, v.judge_weight);
  v_max := coalesce((p->>'max_votes_per_10_min')::int, v.max_votes_per_10_min);
  if abs(v_vote + v_judge - 1) > 0.001 then
    raise exception 'Vote weight and judge weight must add up to 100%%.';
  end if;
  if v_max < 1 or v_max > 100 then
    raise exception 'The rate limit must be a whole number from 1 to 100.';
  end if;
  update public.settings
  set registration_open = coalesce((p->>'registration_open')::boolean, registration_open),
      submissions_open = coalesce((p->>'submissions_open')::boolean, submissions_open),
      voting_open = coalesce((p->>'voting_open')::boolean, voting_open),
      results_published = coalesce((p->>'results_published')::boolean, results_published),
      auto_publish = coalesce((p->>'auto_publish')::boolean, auto_publish),
      vote_weight = v_vote,
      judge_weight = v_judge,
      max_votes_per_10_min = v_max,
      require_confirmed_email = coalesce((p->>'require_confirmed_email')::boolean, require_confirmed_email)
  where id = 1
  returning * into v;
  return v;
end;
$$;

-- Public numbers only. No names, emails, or phones.
create or replace function public.public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'entries', (select count(*) from public.entries where status = 'published'),
    'votes', (select coalesce(sum(vote_count), 0) from public.entries where status = 'published'),
    'writers', (select count(*) from public.profiles where role = 'contestant')
  )
$$;

-- Averages only. Individual judge notes stay private.
create or replace function public.results_source(p_preview boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_published boolean;
  v_rows jsonb;
begin
  select results_published into v_published from public.settings where id = 1;
  if not coalesce(v_published, false) and not (coalesce(p_preview, false) and public.is_admin()) then
    return jsonb_build_object('published', false, 'rows', '[]'::jsonb);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'public_code', e.public_code,
    'title', e.title,
    'category', e.category,
    'author_pen_name', e.author_pen_name,
    'author_state', e.author_state,
    'author_public_name', e.author_public_name,
    'vote_count', e.vote_count,
    'excerpt', e.excerpt,
    'judge_avg', s.avg_score,
    'judge_count', coalesce(s.n, 0)
  )), '[]'::jsonb)
  into v_rows
  from public.entries e
  left join lateral (
    select avg((craft + originality + theme + language) / 4.0) as avg_score, count(*) as n
    from public.scores sc
    where sc.entry_id = e.id
  ) s on true
  where e.status = 'published';

  return jsonb_build_object('published', coalesce(v_published, false), 'rows', v_rows);
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- Clients may read what a policy allows. They may not write tables directly.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.votes enable row level security;
alter table public.scores enable row level security;
alter table public.settings enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists entries_select on public.entries;
create policy entries_select on public.entries
for select to anon, authenticated
using (
  status = 'published'
  or author_id = auth.uid()
  or public.is_admin()
  or (public.is_judge() and status in ('submitted', 'published'))
);

drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes
for select to authenticated
using (voter_id = auth.uid() or public.is_admin());

drop policy if exists scores_select on public.scores;
create policy scores_select on public.scores
for select to authenticated
using (judge_id = auth.uid() or public.is_admin());

drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings
for select to anon, authenticated
using (true);

revoke all on public.profiles from anon, authenticated;
revoke all on public.entries from anon, authenticated;
revoke all on public.votes from anon, authenticated;
revoke all on public.scores from anon, authenticated;
revoke all on public.settings from anon, authenticated;

grant select on public.profiles to authenticated;
grant select on public.entries to anon, authenticated;
grant select on public.votes to authenticated;
grant select on public.scores to authenticated;
grant select on public.settings to anon, authenticated;

-- Function execute rights. PUBLIC would otherwise be able to call these.
revoke all on function public.perform_vote(uuid, uuid, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.cast_vote(uuid, text, text) from public;
revoke all on function public.cast_vote_as(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.cast_vote(uuid, text, text) to authenticated;
grant execute on function public.cast_vote_as(uuid, uuid, text, text, text) to service_role;

revoke all on function public.become_contestant(jsonb) from public;
grant execute on function public.become_contestant(jsonb) to authenticated;
revoke all on function public.set_avatar(text) from public;
grant execute on function public.set_avatar(text) to authenticated;
revoke all on function public.save_my_entry(text, text, text, text, boolean, boolean, boolean) from public;
grant execute on function public.save_my_entry(text, text, text, text, boolean, boolean, boolean) to authenticated;
revoke all on function public.save_my_score(uuid, integer, integer, integer, integer, text) from public;
grant execute on function public.save_my_score(uuid, integer, integer, integer, integer, text) to authenticated;

revoke all on function public.admin_set_role(uuid, text) from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
revoke all on function public.admin_set_banned(uuid, boolean) from public;
grant execute on function public.admin_set_banned(uuid, boolean) to authenticated;
revoke all on function public.admin_set_entry_status(uuid, text) from public;
grant execute on function public.admin_set_entry_status(uuid, text) to authenticated;
revoke all on function public.admin_remove_vote(uuid, text) from public;
grant execute on function public.admin_remove_vote(uuid, text) to authenticated;
revoke all on function public.admin_update_settings(jsonb) from public;
grant execute on function public.admin_update_settings(jsonb) to authenticated;

revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;
revoke all on function public.results_source(boolean) from public;
grant execute on function public.results_source(boolean) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_judge() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: public pages listen for vote_count changes on published entries.
-- ---------------------------------------------------------------------------

alter table public.entries replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.entries;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.votes;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Storage for optional profile photos. The folder name must be the user id.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'avatars');

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects
for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
