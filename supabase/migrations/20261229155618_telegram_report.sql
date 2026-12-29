-- The two additional daily counters have no session, account or lesson column values.
alter table a101_usage.counts
  drop constraint counts_check,
  drop constraint counts_metric_lesson_check,
  add constraint counts_period_check check (
    metric in ('day','start','signup') or extract(day from period) = 1
  ),
  add constraint counts_metric_lesson_check check (
    (metric in ('day','start','signup','month','reach1','reach3','reach5','reach10','reach20','reach50') and lesson = '')
    or (metric in ('open','end','done') and (
      lesson ~ '^(da|bi|de|ml|ai)-([1-9]|1[0-6])-[1-6]$'
      or lesson ~ '^team-[1-6]-[1-3]$'
    ))
  );

create or replace function public.a101_count(metrics text[], lesson_id text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  first_day date := date_trunc('month', today::timestamp)::date;
begin
  if cardinality(metrics) not between 1 and 6 or metrics is null or lesson_id is null
    or exists (select 1 from unnest(metrics) m group by m having count(*) > 1)
    or ((lesson_id <> '') <> (metrics && array['open','end','done']))
    or ('signup' = any(metrics) and cardinality(metrics) <> 1)
    or ('start' = any(metrics) and not metrics @> array['open','reach1']) then
    raise exception 'Invalid counters';
  end if;
  delete from a101_usage.counts where period < first_day - interval '11 months';
  insert into a101_usage.counts as c (period, metric, lesson, total)
    select case when m in ('day','start','signup') then today else first_day end, m,
           case when m in ('open','end','done') then lesson_id else '' end, 1
      from unnest(metrics) m order by 1, 2, 3
    on conflict (period, metric, lesson) do update set total = c.total + 1;
end $$;
revoke all on function public.a101_count(text[], text) from public, anon, authenticated;
grant execute on function public.a101_count(text[], text) to service_role;

-- Only the database owner sets up delivery. No reporting endpoint in the Data API.
create schema a101_bot;
revoke all on schema a101_bot from public, anon, authenticated, service_role;
create table a101_bot.delivery (
  singleton boolean primary key default true check (singleton),
  challenge uuid,
  expires timestamptz,
  chat_id bigint check (chat_id > 0),
  last_sent date
);
alter table a101_bot.delivery enable row level security;
create policy no_client_access on a101_bot.delivery for all to public using (false) with check (false);
revoke all on a101_bot.delivery from public, anon, authenticated, service_role;
insert into a101_bot.delivery default values;

create function a101_bot.report(day_utc date) returns text
language sql stable security invoker set search_path = '' as $$
  select format(E'Аналитика 101 · %s (UTC)\n\nОткрыли сайт — %s\nСоздали аккаунт — %s\nНачали обучение — %s\n\nТолько с согласия на статистику. Посещения и первые открытия урока считаются по браузерам.',
                to_char(day_utc,'DD.MM.YYYY'),
                coalesce(max(total) filter (where metric='day'),0),
                coalesce(max(total) filter (where metric='signup'),0),
                coalesce(max(total) filter (where metric='start'),0))
    from a101_usage.counts
   where period=day_utc and lesson='' and metric in ('day','signup','start');
$$;

-- No bot token in the job definition, an HTTP queue or an API response.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create function a101_bot.telegram(method text, payload jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  token text;
  code int;
  answer jsonb;
begin
  if method is null or method not in ('getMe','getUpdates','sendMessage') then
    raise exception 'Unsupported Telegram method';
  end if;
  select btrim(decrypted_secret) into token from vault.decrypted_secrets
   where name='a101_telegram_bot_token';
  if token is null or token !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$' then
    raise exception 'Configure a101_telegram_bot_token in Vault';
  end if;
  begin
    select status, content::jsonb into code, answer
      from extensions.http_post(('https://api.telegram.org/bot' || token || '/' || method)::varchar,
                                payload::text::varchar, 'application/json'::varchar);
  exception when others then
    raise exception 'Telegram transport error';
  end;
  if code is distinct from 200 or answer->'ok' is distinct from 'true'::jsonb then
    raise exception 'Telegram rejected % (HTTP %)', method, code;
  end if;
  return answer->'result';
end $$;

-- A random, short-lived deep link prevents another visitor from subscribing.
create function a101_bot.pair_link() returns text
language plpgsql security invoker set search_path = '' as $$
declare
  username text;
  nonce uuid := gen_random_uuid();
begin
  username := a101_bot.telegram('getMe','{}')->>'username';
  if username is null or username !~ '^[a-zA-Z0-9_]+$' then raise exception 'Missing bot username'; end if;
  update a101_bot.delivery set challenge=nonce, expires=now()+interval '30 minutes' where chat_id is null;
  if not found then raise exception 'Already paired'; end if;
  return 'https://t.me/'||username||'?start='||nonce;
end $$;

create function a101_bot.send_yesterday() returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  yesterday date := (now() at time zone 'UTC')::date - 1;
  destination bigint;
begin
  -- Serialize manual and scheduled runs. A rejected request rolls back the claim.
  update a101_bot.delivery set last_sent=yesterday
   where chat_id is not null and (last_sent is null or last_sent < yesterday)
   returning chat_id into destination;
  if not found then return false; end if;
  perform a101_bot.telegram('sendMessage',
    jsonb_build_object('chat_id',destination,'text',a101_bot.report(yesterday)));
  return true;
end $$;

create function a101_bot.connect() returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  nonce uuid;
  target bigint;
  updates jsonb;
begin
  select challenge into nonce from a101_bot.delivery
   where chat_id is null and expires>now() for update;
  if nonce is null then raise exception 'No active pairing link'; end if;
  updates := a101_bot.telegram('getUpdates','{"timeout":0,"allowed_updates":["message"]}');
  select (message#>>'{chat,id}')::bigint into target
    from (select u->'message' as message from jsonb_array_elements(updates) u) m
   where message->>'text'='/start '||nonce
     and message#>>'{chat,type}'='private'
     and message#>>'{from,id}'=message#>>'{chat,id}'
     and message#>>'{from,is_bot}'='false'
   limit 1;
  if target is null then return false; end if;
  update a101_bot.delivery set chat_id=target, challenge=null, expires=null;
  -- Supabase Cron uses UTC. 06:00 UTC is 09:00 in Europe/Minsk.
  perform cron.schedule('a101-telegram-daily','0 6 * * *','select a101_bot.send_yesterday()');
  perform a101_bot.telegram('sendMessage',jsonb_build_object('chat_id',target,
    'text','Аналитика 101 подключена. Каждый день в 09:00 по Минску пришлю отчёт за предыдущие сутки по UTC.'));
  return true;
end $$;
revoke all on all functions in schema a101_bot from public, anon, authenticated, service_role;
