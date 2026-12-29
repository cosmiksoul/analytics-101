-- Requires the existing course sessions, pg_cron, http and Vault.
-- Pairing and preferences are account data and never enter the anonymous counters.
create schema a101_reminders;
revoke all on schema a101_reminders from public, anon, authenticated, service_role;

create table a101_reminders.bot (
  singleton boolean primary key default true check(singleton),
  username text not null,
  recent_updates bigint[] not null default '{}'
);
create table a101_reminders.settings (
  owner uuid primary key references a101.accounts(owner) on delete cascade,
  chat_id bigint unique check(chat_id>0),
  ticket uuid unique,
  valid_until timestamptz,
  pending_chat bigint check(pending_chat>0),
  pin text,
  attempts int not null default 0,
  local_time time not null default '19:00',
  weekdays int[] not null default '{1,2,3,4,5}',
  zone text not null default 'Europe/Minsk',
  next_at timestamptz,
  last_day date,
  tested_at timestamptz,
  failures int not null default 0,
  check(next_at is null or chat_id is not null),
  check(chat_id is null or (ticket is null and pending_chat is null and pin is null))
);
create index student_next on a101_reminders.settings(next_at) where next_at is not null;
create index student_pending on a101_reminders.settings(valid_until) where chat_id is null;
alter table a101_reminders.settings enable row level security;
alter table a101_reminders.bot enable row level security;
create policy private_settings on a101_reminders.settings for all to public using(false) with check(false);
create policy private_bot on a101_reminders.bot for all to public using(false) with check(false);

-- Find the next wall clock occurrence in the student's IANA zone, including DST.
create function a101_reminders.next_time(weekdays int[], local_time time, zone text,
                                          after_at timestamptz, last_day date)
returns timestamptz language sql stable set search_path='' as $$
  with days as (
    select (after_at at time zone zone)::date + n as d from generate_series(0,7) n
  )
  select min((d+local_time) at time zone zone) from days
   where extract(isodow from d)::int=any(weekdays) and d is distinct from last_day
     and (d+local_time) at time zone zone > after_at;
$$;

-- Only the student token can be used. Never put the URL, message or response in logs.
create function a101_reminders.telegram(method text, payload jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
  token text;
  code int;
  answer jsonb;
begin
  if method is null or method not in ('getMe','getWebhookInfo','setWebhook','setMyCommands','sendMessage') then
    raise exception 'Unsupported student bot method';
  end if;
  select btrim(decrypted_secret) into token from vault.decrypted_secrets where name='a101_student_bot_token';
  if token is null or token !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$'
    or exists(select 1 from vault.decrypted_secrets where name='a101_telegram_bot_token'
              and split_part(btrim(decrypted_secret),':',1)=split_part(token,':',1)) then
    raise exception 'A separate student bot token is required';
  end if;
  begin
    select status,content::jsonb into code,answer
      from extensions.http_post(('https://api.telegram.org/bot'||token||'/'||method)::varchar,
                                payload::text::varchar,'application/json'::varchar);
  exception when others then
    raise exception 'Student bot transport error';
  end;
  if method='sendMessage' and code=403 then
    raise exception 'Bot blocked' using errcode='P0403';
  end if;
  if code is distinct from 200 or answer->'ok' is distinct from 'true'::jsonb then
    raise exception 'Student bot rejected % (HTTP %)',method,code;
  end if;
  return answer->'result';
end $$;

create function a101_reminders.notify(recipient bigint, body text, label text default null, link text default null)
returns void language plpgsql set search_path='' as $$
declare
  payload jsonb := jsonb_build_object('chat_id',recipient,'text',body,
    'link_preview_options',jsonb_build_object('is_disabled',true));
begin
  if link is not null then
    if not starts_with(link,'https://cosmiksoul.github.io/analytics-101/') then raise exception 'Invalid lesson'; end if;
    payload := payload || jsonb_build_object('reply_markup',jsonb_build_object('inline_keyboard',
      jsonb_build_array(jsonb_build_array(jsonb_build_object('text',label,'url',link)))));
  end if;
  perform a101_reminders.telegram('sendMessage',payload);
end $$;

-- BEGIN reminder catalog
-- Rebuild from the published lesson order with tools/prepare_reminder_catalog.py.
create table a101_reminders.catalog (
  singleton boolean primary key check (singleton),
  book jsonb not null check (jsonb_typeof(book->'lessons')='object')
);
alter table a101_reminders.catalog enable row level security;
create policy no_client_access on a101_reminders.catalog for all to public using (false) with check (false);
revoke all on a101_reminders.catalog from public, anon, authenticated, service_role;

-- Mirror engine/continuation.js using only the synchronized reading position.
create function a101_reminders.lesson(progress jsonb) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  book jsonb;
  route text;
  paths jsonb;
  stages jsonb;
  stage integer := 0;
  active text[];
  cursor_index integer;
  last_read text[] := string_to_array(progress->>'last','#');
  old_route text := last_read[3];
  saved text[];
  target text;
  item jsonb;
  href text;
begin
  select c.book into strict book from a101_reminders.catalog c where c.singleton;
  paths := book->'paths';
  if not exists (select 1 from jsonb_array_elements(paths->old_route) part where part ? last_read[1]) then
    old_route := '';
  end if;
  route := coalesce(progress->>'path',old_route);
  stages := paths->route;
  if stages is null then
    route := '';
    active := array(select jsonb_array_elements_text(
      case when progress->>'route'='core' then book->'core' else book->'sequence' end));
  else
    if (progress->>('start/'||route)) ~ '^[0-9]{1,4}$' then
      stage := (progress->>('start/'||route))::integer;
      if stage >= jsonb_array_length(stages) then stage := 0; end if;
    end if;
    active := array(
      select l.id from jsonb_array_elements(stages) with ordinality s(part,n)
      cross join lateral jsonb_array_elements_text(s.part) with ordinality l(id,n)
      where s.n > stage order by s.n,l.n);
    saved := string_to_array(progress->>('position/'||route),'#');
    if old_route <> route and saved[1] = any(active) then last_read := saved; end if;
  end if;
  -- Resume an unfinished lesson, then move forward, then return to gaps.
  cursor_index := coalesce(array_position(active,last_read[1]),1);
  select l.id into target from unnest(active) with ordinality l(id,n)
    where progress->('done/'||l.id) is distinct from '1'::jsonb
    order by l.n < cursor_index, l.n limit 1;
  if target is null then return null; end if;
  item := book->'lessons'->target;
  href := 'https://cosmiksoul.github.io/analytics-101/'||(item->>'file')||'.html';
  if route<>'' then href := href||'?path='||route; end if;
  if target=last_read[1] and (book->'sections'->((item->>'group')::int)) ? last_read[2] then
    href := href||'#'||last_read[2];
  end if;
  return jsonb_build_object('url',href,'title',item->>'title','id',target);
end $$;
revoke all on function a101_reminders.lesson(jsonb) from public, anon, authenticated, service_role;
-- END reminder catalog

create function a101_reminders.remind(recipient bigint, progress jsonb)
returns boolean language plpgsql set search_path='' as $$
declare
  lesson jsonb := a101_reminders.lesson(progress);
begin
  if lesson is null then return false; end if;
  perform a101_reminders.notify(recipient,
    E'Аналитика 101 · Время для занятия\n\n'||upper(split_part(lesson->>'id','-',1))||' '||
    split_part(lesson->>'id','-',2)||'.'||split_part(lesson->>'id','-',3)||' · '||(lesson->>'title')||
    E'\n\nИзменить расписание можно в «Моём обучении». Отключить бота — /stop.',
    'Открыть урок',lesson->>'url');
  return true;
end $$;

-- Authenticate with the same expiring device proof as course-sync. No caller-supplied owner.
create function a101_reminders.account(proof text, action text, input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid;
  s a101_reminders.settings;
  bot_name text;
  selected_days int[];
  tm time;
  tz text;
begin
  select owner into uid from a101.devices where digest=proof and expires>now();
  if uid is null then return '{"error":"expired"}'; end if;
  select username into bot_name from a101_reminders.bot;
  if bot_name is null then return '{"error":"unavailable"}'; end if;
  if action='link' then
    insert into a101_reminders.settings(owner) values(uid) on conflict do nothing;
  end if;
  select * into s from a101_reminders.settings where owner=uid for update;
  if action='status' then
    null;
  elsif action='unlink' then
    delete from a101_reminders.settings where owner=uid;
    return '{"linked":false}';
  elsif action='link' then
    if s.chat_id is not null then return '{"error":"linked"}'; end if;
    if s.valid_until > now()+interval '9 minutes 45 seconds' then return '{"error":"limit"}'; end if;
    update a101_reminders.settings set ticket=gen_random_uuid(), valid_until=now()+interval '10 minutes',
      pending_chat=null,pin=null,attempts=0 where owner=uid returning * into s;
    return jsonb_build_object('url','https://t.me/'||bot_name||'?start='||s.ticket,'expires',s.valid_until);
  elsif action='confirm' then
    if s.chat_id is not null then return '{"error":"linked"}'; end if;
    if s.pending_chat is null or s.valid_until<=now() or s.attempts>=5 or s.pin is null then
      return '{"error":"code"}';
    end if;
    if input->>'code' is distinct from s.pin then
      update a101_reminders.settings set attempts=attempts+1 where owner=uid;
      return '{"error":"code"}';
    end if;
    begin
      update a101_reminders.settings set chat_id=pending_chat,ticket=null,valid_until=null,
        pending_chat=null,pin=null,attempts=0 where owner=uid returning * into s;
    exception when unique_violation then return '{"error":"linked"}';
    end;
  elsif action in ('save','test') then
    if s.chat_id is null then return '{"error":"invalid"}'; end if;
    if action='test' then
      if s.tested_at>now()-interval '1 minute' then return '{"error":"limit"}'; end if;
      update a101_reminders.settings set tested_at=now() where owner=uid;
      begin
        if not a101_reminders.remind(s.chat_id,(select data from a101.accounts where owner=uid)) then
          return '{"error":"complete"}';
        end if;
      exception when sqlstate 'P0403' then
        delete from a101_reminders.settings where owner=uid;
        return '{"error":"blocked"}';
      when others then return '{"error":"unavailable"}';
      end;
    else
      tz:=input->>'timezone';
      if jsonb_typeof(input->'enabled') is distinct from 'boolean'
        or jsonb_typeof(input->'days') is distinct from 'array'
        or coalesce(input->>'time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        or tz is null or length(tz)>80 or not exists(select 1 from pg_timezone_names where name=tz)
        then return '{"error":"invalid"}'; end if;
      if jsonb_array_length(input->'days') not between 1 and 7
        or exists(select 1 from jsonb_array_elements(input->'days') d
                  where jsonb_typeof(d)<>'number' or d::text !~ '^[1-7]$')
        then return '{"error":"invalid"}'; end if;
      select array_agg(distinct d::int order by d::int) into selected_days from jsonb_array_elements_text(input->'days') d;
      tm:=(input->>'time')::time;
      update a101_reminders.settings set weekdays=selected_days,local_time=tm,zone=tz,failures=0,
        next_at=case when (input->>'enabled')::boolean then
          a101_reminders.next_time(selected_days,tm,tz,now(),s.last_day) end
        where owner=uid returning * into s;
    end if;
  else return '{"error":"invalid"}';
  end if;
  if s.chat_id is null then return '{"linked":false}'; end if;
  return jsonb_build_object('linked',true,'enabled',s.next_at is not null,
    'time',to_char(s.local_time,'HH24:MI'),'days',s.weekdays,'timezone',s.zone);
end $$;

-- Only the authenticated Telegram webhook can propose a private chat. A second
-- step in the signed-in cabinet proves that the reader controls both endpoints.
create function a101_reminders.incoming(hook_key text, sender bigint, event_id bigint, command text, ticket_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  s a101_reminders.settings;
  pin_code text;
  cabinet constant text := 'https://cosmiksoul.github.io/analytics-101/personal.html#reminders';
begin
  if event_id is null or event_id<0 or sender is null or sender<=0
    or command is null or command not in ('start','stop')
    or hook_key is null or hook_key !~ '^[0-9a-f]{32}$'
    or not exists (select 1 from vault.decrypted_secrets
                   where name='a101_student_webhook' and decrypted_secret=hook_key) then
    return '{}';
  end if;
  update a101_reminders.bot set recent_updates=array_prepend(event_id,recent_updates[1:63])
    where singleton and not event_id=any(recent_updates);
  if not found then return '{}'; end if;
  if command='stop' then
    delete from a101_reminders.settings where chat_id=sender or pending_chat=sender;
    perform a101_reminders.notify(sender,'Напоминания отключены. Привязки к личному кабинету больше нет.');
  elsif exists(select 1 from a101_reminders.settings where chat_id=sender) then
    perform a101_reminders.notify(sender,'Этот чат уже подключён. Расписание можно изменить в кабинете. Для отключения отправьте /stop.',
      'Моё расписание',cabinet);
  elsif ticket_code is null or ticket_code='' then
    perform a101_reminders.notify(sender,
      'Я напомню о занятии и пришлю ссылку на урок. Чтобы начать, войдите в «Аналитику 101» и подключите Telegram в разделе напоминаний.',
      'Открыть кабинет',cabinet);
  else
    if ticket_code ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
      select * into s from a101_reminders.settings
        where ticket=ticket_code::uuid and valid_until>now() and chat_id is null and pending_chat is null for update;
    end if;
    if s.owner is null then
      perform a101_reminders.notify(sender,
        'Ссылка уже использована или устарела. Если код уже пришёл, введите его в кабинете или запросите новую ссылку.',
        'Открыть кабинет',cabinet);
    else
      delete from a101_reminders.settings where pending_chat=sender;
      pin_code:=lpad((('x'||left(gen_random_uuid()::text,7))::bit(28)::int % 1000000)::text,6,'0');
      update a101_reminders.settings set pending_chat=sender, ticket=null, pin=pin_code where owner=s.owner;
      perform a101_reminders.notify(sender,
        'Код для привязки Telegram к «Аналитике 101»: '||pin_code||
        E'\n\nВведите его в том же личном кабинете, где запросили ссылку. Никому не пересылайте код. Если это были не вы, отправьте /stop.');
    end if;
  end if;
  return '{}';
exception when sqlstate 'P0403' then
  delete from a101_reminders.settings where chat_id=sender or pending_chat=sender;
  return '{}';
end $$;

-- Cron takes only due rows. Lock each subscription against concurrent schedule
-- edits and duplicate runs. No outbound request when the queue is empty.
create function a101_reminders.send_due() returns int
language plpgsql set search_path='' as $$
declare
  s a101_reminders.settings;
  delivered int:=0;
  sent boolean;
  today date;
begin
  delete from a101_reminders.settings where chat_id is null and valid_until<=now();
  for s in select * from a101_reminders.settings where next_at<=now()
           order by next_at limit 20 for update skip locked loop
    today:=(now() at time zone s.zone)::date;
    begin
      if s.next_at<now()-interval '1 hour' or (s.next_at at time zone s.zone)::date<>today or s.last_day=today then
        update a101_reminders.settings set failures=0,
          next_at=a101_reminders.next_time(s.weekdays,s.local_time,s.zone,now(),s.last_day)
          where owner=s.owner;
        continue;
      end if;
      sent:=a101_reminders.remind(s.chat_id,(select data from a101.accounts where owner=s.owner));
      -- If the selected programme is complete, keep the chat but pause reminders.
      update a101_reminders.settings set failures=0,
        last_day=case when sent then today else last_day end,
        next_at=case when sent then a101_reminders.next_time(s.weekdays,s.local_time,s.zone,now(),today) end
        where owner=s.owner;
      if sent then delivered:=delivered+1; end if;
    exception when sqlstate 'P0403' then
      delete from a101_reminders.settings where owner=s.owner;
    when others then
      -- A transport failure does not cancel other students' messages.
      update a101_reminders.settings set failures=case when s.failures<2 then s.failures+1 else 0 end,
        next_at=case when s.failures<2 and ((now()+interval '5 minutes') at time zone s.zone)::date=today
                     then now()+interval '5 minutes'
                     else a101_reminders.next_time(s.weekdays,s.local_time,s.zone,now(),today) end
        where owner=s.owner;
    end;
  end loop;
  return delivered;
end $$;

create function a101_reminders.configure(project_ref text) returns text
language plpgsql set search_path='' as $$
declare
  username_value text;
  target text;
  existing text;
  hook_key text;
begin
  if project_ref is null or project_ref !~ '^[a-z0-9]{20}$' then raise exception 'Invalid project reference'; end if;
  if not exists(select 1 from a101_reminders.catalog) then raise exception 'Load lesson catalog first'; end if;
  username_value:=a101_reminders.telegram('getMe','{}')->>'username';
  if username_value is null or username_value !~ '^[a-zA-Z0-9_]+$' or lower(username_value)='course_stat_bot'
    then raise exception 'Use a separate student bot'; end if;
  target:='https://'||project_ref||'.supabase.co/functions/v1/student-reminders';
  existing:=a101_reminders.telegram('getWebhookInfo','{}')->>'url';
  if existing<>'' and existing<>target then raise exception 'Another webhook is already installed'; end if;
  select decrypted_secret into hook_key from vault.decrypted_secrets where name='a101_student_webhook';
  if hook_key is null then
    hook_key:=replace(gen_random_uuid()::text,'-','');
    perform vault.create_secret(hook_key,'a101_student_webhook');
  end if;
  insert into a101_reminders.bot(username) values(username_value)
    on conflict(singleton) do update set username=excluded.username;
  perform a101_reminders.telegram('setMyCommands',
    '{"commands":[{"command":"start","description":"Подключить напоминания в кабинете"},{"command":"stop","description":"Отключить напоминания и отвязать Telegram"}],"scope":{"type":"all_private_chats"}}');
  perform a101_reminders.telegram('setWebhook',jsonb_build_object(
    'url',target,'allowed_updates',jsonb_build_array('message'),'max_connections',1,'secret_token',hook_key));
  perform cron.schedule('a101-student-reminders','* * * * *','select a101_reminders.send_due()');
  return username_value;
end $$;

-- The Edge Function alone can invoke these narrow entry points.
create function public.a101_student_account(proof text,action text,input jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select a101_reminders.account(proof,action,input);
$$;
create function public.a101_student_message(hook_key text,sender bigint,event_id bigint,command text,ticket_code text)
returns jsonb language sql security invoker set search_path='' as $$
  select a101_reminders.incoming(hook_key,sender,event_id,command,ticket_code);
$$;
revoke all on all tables in schema a101_reminders from public,anon,authenticated,service_role;
revoke all on all functions in schema a101_reminders from public,anon,authenticated,service_role;
revoke all on function public.a101_student_account(text,text,jsonb),
  public.a101_student_message(text,bigint,bigint,text,text) from public,anon,authenticated,service_role;
grant usage on schema a101_reminders to service_role;
grant execute on function a101_reminders.account(text,text,jsonb),
  a101_reminders.incoming(text,bigint,bigint,text,text),
  public.a101_student_account(text,text,jsonb),
  public.a101_student_message(text,bigint,bigint,text,text) to service_role;
