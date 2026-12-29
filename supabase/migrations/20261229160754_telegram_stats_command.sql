-- Command requests do not change the scheduled delivery watermark. Telegram may
-- redeliver updates, and its IDs can jump after a long period of inactivity.
alter table a101_bot.delivery add column recent_updates bigint[] not null default '{}';

create or replace function a101_bot.telegram(method text, payload jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  token text;
  code int;
  answer jsonb;
begin
  if method is null or method not in ('getMe','getUpdates','sendMessage',
    'getWebhookInfo','setWebhook','deleteWebhook','getMyCommands','setMyCommands') then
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

-- Owner-only setup. Install after pairing, or pass NULL before changing chats.
create function a101_bot.configure_stats(project_ref text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  recipient bigint;
  target text;
  existing text;
  hook_key text;
  scope jsonb;
  commands jsonb;
begin
  select chat_id into recipient from a101_bot.delivery where singleton for update;
  if recipient is null then raise exception 'Pair the private chat first'; end if;
  scope := jsonb_build_object('type','chat','chat_id',recipient);
  select coalesce(jsonb_agg(c),'[]'::jsonb) into commands
    from jsonb_array_elements(a101_bot.telegram('getMyCommands',jsonb_build_object('scope',scope))) c
   where c->>'command'<>'stats';
  if project_ref is null then
    perform a101_bot.telegram('deleteWebhook','{}');
    perform a101_bot.telegram('setMyCommands',jsonb_build_object('scope',scope,'commands',commands));
    delete from vault.secrets where name='a101_stats_webhook';
    return false;
  end if;
  if project_ref !~ '^[a-z0-9]{20}$' then raise exception 'Invalid project reference'; end if;
  target := 'https://'||project_ref||'.supabase.co/functions/v1/telegram-stats';
  existing := a101_bot.telegram('getWebhookInfo','{}')->>'url';
  if existing<>'' and existing<>target then raise exception 'Bot already has another webhook'; end if;
  select decrypted_secret into hook_key from vault.decrypted_secrets where name='a101_stats_webhook';
  if hook_key is null then
    hook_key := replace(gen_random_uuid()::text,'-','');
    perform vault.create_secret(hook_key,'a101_stats_webhook');
  end if;
  commands := commands || jsonb_build_array(jsonb_build_object(
    'command','stats','description','Статистика за сегодня с 00:00 UTC'));
  perform a101_bot.telegram('setMyCommands',jsonb_build_object('scope',scope,'commands',commands));
  perform a101_bot.telegram('setWebhook',jsonb_build_object(
    'url',target,'allowed_updates',jsonb_build_array('message'),'max_connections',1,'secret_token',hook_key));
  return true;
end $$;
revoke all on function a101_bot.configure_stats(text) from public, anon, authenticated, service_role;

-- Only the private helper can read Vault or address the paired chat. Neither
-- the webhook nor its API role can select secrets, reports or the recipient.
create function a101_bot.stats_command(hook_secret text, sender bigint, event_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  destination bigint;
  utc_now timestamp := now() at time zone 'UTC';
begin
  if event_id is null or event_id<0 or sender is null or sender<=0
    or hook_secret is null or hook_secret !~ '^[0-9a-f]{32}$'
    or not exists (select 1 from vault.decrypted_secrets
                    where name='a101_stats_webhook' and decrypted_secret=hook_secret) then
    return false;
  end if;
  update a101_bot.delivery set recent_updates=array_prepend(event_id,recent_updates[1:63])
   where chat_id=sender and not (event_id=any(recent_updates))
   returning chat_id into destination;
  if not found then return false; end if;
  perform a101_bot.telegram('sendMessage',jsonb_build_object(
    'chat_id',destination,
    'text',a101_bot.report(utc_now::date)||E'\n\nДанные на '||to_char(utc_now,'HH24:MI')||' UTC.'));
  return true;
end $$;
revoke all on function a101_bot.stats_command(text,bigint,bigint) from public, anon, authenticated, service_role;
grant usage on schema a101_bot to service_role;
grant execute on function a101_bot.stats_command(text,bigint,bigint) to service_role;

create function public.a101_telegram_stats(hook_secret text, sender bigint, event_id bigint)
returns boolean language sql security invoker set search_path = '' as $$
  select a101_bot.stats_command(hook_secret,sender,event_id);
$$;
revoke all on function public.a101_telegram_stats(text,bigint,bigint) from public, anon, authenticated;
grant execute on function public.a101_telegram_stats(text,bigint,bigint) to service_role;
