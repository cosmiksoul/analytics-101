-- One random id per submission, independent of auth.users and course progress.
create table public.a101_survey (
  id uuid primary key,
  submitted_on date not null default (now() at time zone 'utc')::date,
  goal text not null check (goal in ('first','work','switch','interview','interest','explore')),
  obstacle text not null check (obstacle in ('start','time','theory','practice','feedback','motivation','none','new','other')),
  experience text not null check (char_length(experience) <= 400),
  useful text[] not null check (cardinality(useful) <= 3 and
    useful <@ array['video','progress','trainer','contest','interview','review','group','own']),
  idea text not null check (char_length(idea) <= 200),
  priority text,
  payment text not null check (payment in ('month','once','unknown_price','free','unsure')),
  monthly_usd numeric(5,2) check (monthly_usd > 0 and monthly_usd <= 999),
  last_free text not null check (last_free in ('finished','active','partial','stopped','never','skip')),
  last_paid text not null check (last_paid in ('finished','active','partial','stopped','never','skip')),
  motivator text not null check (motivator in ('goal','routine','feedback','deadline','group','money','interest','none','other')),
  check (('own' = any(useful)) = (length(btrim(idea)) > 0)),
  check (priority is null or priority = any(useful)),
  check ((priority is null) = (payment in ('free','unsure'))),
  check ((payment = 'month') = (monthly_usd is not null))
);
alter table public.a101_survey enable row level security;
revoke all on table public.a101_survey from public, anon, authenticated, service_role;
grant insert, select on table public.a101_survey to service_role;
