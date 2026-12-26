-- One row per counter. No event, visitor, session, auth or survey records.
create schema a101_usage;
revoke all on schema a101_usage from public, anon, authenticated;
grant usage on schema a101_usage to service_role;

create table a101_usage.counts (
  period date not null,
  metric text not null,
  lesson text not null default '',
  total bigint not null check (total > 0),
  primary key (period, metric, lesson),
  check (metric = 'day' or extract(day from period) = 1),
  check (
    (metric in ('day','month','reach1','reach3','reach5','reach10','reach20','reach50') and lesson = '')
    or (metric in ('open','end','done') and lesson ~ '^(da|bi|de|ml|ai)-([1-9]|1[0-6])-[1-6]$')
  )
);
alter table a101_usage.counts enable row level security;
revoke all on a101_usage.counts from public, anon, authenticated, service_role;
grant select, insert, update, delete on a101_usage.counts to service_role;

-- Only the Edge Function calls this RPC. A client cannot supply a date, an
-- increment, or a filter. All updates in a single request commit together.
create function public.a101_count(metrics text[], lesson_id text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  first_day date := date_trunc('month', today::timestamp)::date;
begin
  if cardinality(metrics) not between 1 and 6 or metrics is null or lesson_id is null
    or exists (select 1 from unnest(metrics) m group by m having count(*) > 1)
    or ((lesson_id <> '') <> (metrics && array['open','end','done'])) then
    raise exception 'Invalid counters';
  end if;
  -- Expire whole calendar months, including the daily series.
  delete from a101_usage.counts where period < first_day - interval '11 months';
  insert into a101_usage.counts as c (period, metric, lesson, total)
    select case when m = 'day' then today else first_day end, m,
           case when m in ('open','end','done') then lesson_id else '' end, 1
      from unnest(metrics) m order by 1, 2, 3
    on conflict (period, metric, lesson) do update set total = c.total + 1;
end $$;
revoke all on function public.a101_count(text[], text) from public, anon, authenticated;
grant execute on function public.a101_count(text[], text) to service_role;
