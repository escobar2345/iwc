-- Contestant sign-in, vote price ₦200, and 60/40 results.
-- Run this after 20261212180000_iwc27_complete.sql. Do not edit that file.

update public.editions
set vote_unit_price = 200
where id = 'iwc27' and vote_unit_price = 100;

create table if not exists public.iwc_login_attempts (
  key text primary key,
  failures int not null default 0,
  locked_until timestamptz
);

alter table public.iwc_login_attempts enable row level security;
revoke all on public.iwc_login_attempts from anon, authenticated;

-- Placeholder fields match CONTESTANT_LOGIN_FIELDS in src/content/edition.js: code and phone.
-- The function never returns another contestant's record. Only the service role may call it.
create or replace function public.iwc_contestant_login(p_code text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  attempt public.iwc_login_attempts;
  uid uuid;
  entry_status text;
  paid timestamptz;
  stored_phone text;
  stored_email text;
  given text;
  stored text;
begin
  p_code := upper(trim(coalesce(p_code, '')));
  if p_code = '' then
    raise exception 'Those details do not match a paid registration.';
  end if;

  insert into public.iwc_login_attempts (key, failures)
  values (p_code, 0)
  on conflict (key) do nothing;

  select * into attempt from public.iwc_login_attempts where key = p_code for update;
  if attempt.locked_until is not null and attempt.locked_until > now() then
    raise exception 'Too many tries. Wait 15 minutes and try again.';
  end if;

  select c.user_id, c.status, c.paid_at, p.phone, p.email
    into uid, entry_status, paid, stored_phone, stored_email
  from public.iwc_contestants c
  join public.iwc_profiles p on p.id = c.user_id
  where upper(c.code) = p_code;

  given := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  stored := right(regexp_replace(coalesce(stored_phone, ''), '\D', '', 'g'), 10);

  if uid is null
     or length(given) < 10
     or given is distinct from stored
     or paid is null
     or entry_status in ('payment_pending', 'rejected', 'disqualified', 'withdrawn') then
    update public.iwc_login_attempts
      set failures = case when failures + 1 >= 8 then 0 else failures + 1 end,
          locked_until = case when failures + 1 >= 8 then now() + interval '15 minutes' else locked_until end
      where key = p_code;
    raise exception 'Those details do not match a paid registration.';
  end if;

  update public.iwc_login_attempts set failures = 0, locked_until = null where key = p_code;
  return jsonb_build_object('user_id', uid, 'email', stored_email);
end $$;

revoke all on function public.iwc_contestant_login(text, text) from public, anon, authenticated;
grant execute on function public.iwc_contestant_login(text, text) to service_role;

-- Keep the published table on the brief's split: judges 60%, paid votes 40%.
create or replace function public.iwc_results(p_preview boolean)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  published boolean;
  judge_cap numeric;
  vote_cap numeric;
  method text;
begin
  select results_published, judge_weight * 100, vote_weight * 100, vote_method
    into published, judge_cap, vote_cap, method
  from public.editions where id = 'iwc27';
  if not published and not (p_preview and public.iwc_is_admin()) then
    return jsonb_build_object('published', false, 'rows', '[]'::jsonb, 'judgeWeight', judge_cap / 100, 'voteWeight', vote_cap / 100);
  end if;
  return jsonb_build_object(
    'published', published,
    'method', method,
    'judgeWeight', judge_cap / 100,
    'voteWeight', vote_cap / 100,
    'rows', coalesce((
      with rubric as (
        select coalesce(sum(max_points), 0) as max_points from public.iwc_rubric where edition_id = 'iwc27'
      ),
      units as (
        select c.id, coalesce(t.units, 0) as units
        from public.iwc_contestants c
        left join public.iwc_vote_totals t on t.contestant_id = c.id
        where c.is_public
      ),
      bounds as (
        select coalesce(max(units), 0) as max_units, coalesce(sum(units), 0) as pool from units
      ),
      judged as (
        select s.contestant_id,
          avg((select coalesce(sum(value::numeric), 0) from jsonb_each_text(s.marks)) / nullif((select max_points from rubric), 0)) as ratio
        from public.iwc_scores s
        where not s.voided
        group by s.contestant_id
      )
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'code', c.code,
        'title', c.title,
        'category', c.category,
        'fullName', p.full_name,
        'voteUnits', u.units,
        'judgePoints', case when j.ratio is null then null else round(j.ratio * judge_cap, 2) end,
        'votePoints', case
          when method = 'pool' then case when b.pool > 0 then round((u.units::numeric / b.pool) * vote_cap, 2) else 0 end
          else case when b.max_units > 0 then round((u.units::numeric / b.max_units) * vote_cap, 2) else 0 end
        end,
        'final', case when j.ratio is null then null else round(
          j.ratio * judge_cap + case
            when method = 'pool' then case when b.pool > 0 then (u.units::numeric / b.pool) * vote_cap else 0 end
            else case when b.max_units > 0 then (u.units::numeric / b.max_units) * vote_cap else 0 end
          end, 2) end,
        'public', c.is_public
      ) order by (j.ratio is null), (
        case when j.ratio is null then null else
          j.ratio * judge_cap + case
            when method = 'pool' then case when b.pool > 0 then (u.units::numeric / b.pool) * vote_cap else 0 end
            else case when b.max_units > 0 then (u.units::numeric / b.max_units) * vote_cap else 0 end
          end
        end
      ) desc nulls last)
      from public.iwc_contestants c
      join public.iwc_profiles p on p.id = c.user_id
      join units u on u.id = c.id
      cross join bounds b
      left join judged j on j.contestant_id = c.id
      where c.is_public
    ), '[]'::jsonb)
  );
end $$;
