-- Opt-in Telegram device authorization and one-off encrypted transfers.
-- Existing links still only grant reminders until a password check in course-sync.
alter table a101_reminders.settings
  add column binding uuid not null unique default gen_random_uuid(),
  add column allow_login boolean not null default false,
  add constraint login_needs_pairing check (not allow_login or chat_id is not null);

-- Nothing here needs to survive a database restart. Binding is per pairing,
-- not per account: disconnecting always invalidates outstanding approvals.
create unlogged table a101_reminders.logins (
  id uuid primary key default gen_random_uuid(),
  digest text not null,
  match_code text not null,
  expires timestamptz not null default now()+interval '5 minutes',
  binding uuid references a101_reminders.settings(binding) on delete cascade,
  nonce text unique,
  state text not null default 'new' check (state in ('new','asked','approved','denied'))
);
create index student_login_expiry on a101_reminders.logins(expires);
create index student_login_pair on a101_reminders.logins(binding);
create unlogged table a101_reminders.transfers (
  id uuid primary key default gen_random_uuid(),
  receipt uuid unique,
  proof text not null,
  payload text not null check (octet_length(payload) between 40 and 2097152),
  expires timestamptz not null default now()+interval '10 minutes'
);
create index student_transfer_expiry on a101_reminders.transfers(expires);
alter table a101_reminders.logins enable row level security;
alter table a101_reminders.transfers enable row level security;
create policy no_client_login on a101_reminders.logins for all to public using(false) with check(false);
create policy no_client_transfer on a101_reminders.transfers for all to public using(false) with check(false);
revoke all on a101_reminders.logins,a101_reminders.transfers from public,anon,authenticated,service_role;

create function a101_reminders.purge_access() returns void language sql set search_path='' as $$
  delete from a101_reminders.logins where expires<=now();
  delete from a101_reminders.transfers where expires<=now();
$$;

-- Keep schedule changes and pairing separate from the password-gated setting.
alter function a101_reminders.account(text,text,jsonb) rename to schedule_account;
revoke all on function a101_reminders.schedule_account(text,text,jsonb) from public,anon,authenticated,service_role;
create function a101_reminders.account(proof text, action text, input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid;
  result jsonb;
  link uuid;
begin
  if action='login-setting' then
    select owner into uid from a101.devices where digest=proof and expires>now();
    if uid is null then return '{"error":"expired"}'; end if;
    if jsonb_typeof(input->'enabled') is distinct from 'boolean' then return '{"error":"invalid"}'; end if;
    select binding into link from a101_reminders.settings
      where owner=uid and chat_id is not null and binding::text=input->>'binding' for update;
    if not found then return '{"error":"invalid"}'; end if;
    -- Password recovery may have invalidated the session while waiting for this lock.
    if not exists(select 1 from a101.devices where digest=proof and owner=uid and expires>clock_timestamp())
      then return '{"error":"expired"}'; end if;
    update a101_reminders.settings set allow_login=(input->>'enabled')::boolean where binding=link;
    if not (input->>'enabled')::boolean then
      delete from a101_reminders.logins where binding=link;
    end if;
    return '{"ok":true}';
  end if;
  result:=a101_reminders.schedule_account(proof,action,input);
  if result->'linked'='true'::jsonb then
    select result || jsonb_build_object('allowLogin',s.allow_login,'binding',s.binding) into result
      from a101_reminders.settings s join a101.devices d using(owner)
      where d.digest=proof and d.expires>now() and s.chat_id is not null;
  end if;
  return coalesce(result,'{"error":"expired"}');
end $$;
create or replace function public.a101_student_account(proof text,action text,input jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select a101_reminders.account(proof,action,input);
$$;

create function a101_reminders.access(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  invalid constant jsonb := '{"ok":false,"error":"invalid"}';
  limited constant jsonb := '{"ok":false,"error":"limit"}';
  elapsed constant jsonb := '{"ok":true,"status":"expired"}';
  uid uuid;
  link uuid;
  req a101_reminders.logins;
  item a101_reminders.transfers;
  bot_name text;
  code text;
  cap int;
  id_text text;
  state_data jsonb;
begin
  -- Only course-sync calls this branch, after password recovery. The public
  -- student-access Edge handler accepts only the six browser actions below.
  if op='reset-login' then
    uid:=(args->>'id')::uuid;
    update a101_reminders.settings set allow_login=false where owner=uid returning binding into link;
    delete from a101_reminders.logins where binding=link;
    return public.a101_service('revoke_all',jsonb_build_object('id',uid));
  end if;
  cap:=case op when 'login-start' then 30 when 'login-poll' then 1500 when 'login-cancel' then 60
    when 'transfer-create' then 10 when 'transfer-take' then 60 when 'transfer-cancel' then 20 end;
  if cap is null or coalesce(args->>'bucket','') !~ '^[0-9a-f]{64}$' then return invalid; end if;
  if public.a101_service('limit',jsonb_build_object('bucket',op||':'||(args->>'bucket'),'max',cap))
       is distinct from 'true'::jsonb then return limited; end if;
  select username into bot_name from a101_reminders.bot;
  if bot_name is null then return '{"ok":false,"error":"unavailable"}'; end if;

  if starts_with(op,'login-') then
    if coalesce(args->>'digest','') !~ '^[0-9a-f]{64}$' then return invalid; end if;
    if op='login-start' then
      code:=lpad((('x'||left(gen_random_uuid()::text,7))::bit(28)::int % 1000000)::text,6,'0');
      insert into a101_reminders.logins(digest,match_code) values(args->>'digest',code) returning * into req;
      return jsonb_build_object('ok',true,'requestId',req.id,'matchCode',code,'expires',req.expires,
        'url','https://t.me/'||bot_name||'?start=login_'||req.id);
    end if;
    id_text:=args->>'requestId';
  else
    if coalesce(args->>'proof','') !~ '^[0-9a-f]{64}$' then return invalid; end if;
    if op='transfer-create' then
      if octet_length(coalesce(args->>'payload','')) not between 40 and 2097152 then
        return '{"ok":false,"error":"too_large"}';
      end if;
      -- Serialize reservations. At most 32 MiB of live encoded copies, including
      -- unclaimed ones. No login, chat id or decryption key is stored with them.
      perform pg_advisory_xact_lock(101, 817);
      if (select count(*)>=1024 or coalesce(sum(octet_length(payload)),0)+octet_length(args->>'payload')>33554432
          from a101_reminders.transfers) then return limited; end if;
      insert into a101_reminders.transfers(proof,payload) values(args->>'proof',args->>'payload') returning * into item;
      return jsonb_build_object('ok',true,'id',item.id,'expires',item.expires,
        'url','https://t.me/'||bot_name||'?start=transfer_'||item.id);
    end if;
    id_text:=args->>'id';
  end if;
  if coalesce(id_text,'') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
    return invalid;
  end if;

  if op='transfer-take' then
    delete from a101_reminders.transfers where receipt=id_text::uuid and proof=args->>'proof'
      and expires>clock_timestamp() returning * into item;
    if not found then return invalid; end if;
    return jsonb_build_object('ok',true,'payload',item.payload);
  elsif op='transfer-cancel' then
    delete from a101_reminders.transfers where id=id_text::uuid and proof=args->>'proof';
    return '{"ok":true}';
  elsif op='login-cancel' then
    delete from a101_reminders.logins where id=id_text::uuid and digest=args->>'digest';
    return '{"ok":true}';
  end if;

  -- A one-use poll proof stays in the requesting browser. Lock pairing before
  -- request, in the same order as unlink/disable. Only the winning poll issues a device.
  if coalesce(args->>'sessionDigest','') !~ '^[a-f0-9]{64}$' then return invalid; end if;
  select * into req from a101_reminders.logins where id=id_text::uuid and digest=args->>'digest'
    and expires>clock_timestamp();
  if not found then return elapsed; end if;
  if req.state='denied' then return '{"ok":true,"status":"denied"}'; end if;
  if req.state<>'approved' then return '{"ok":true,"status":"pending"}'; end if;
  select owner into uid from a101_reminders.settings where binding=req.binding and allow_login for update;
  if not found then return elapsed; end if;
  delete from a101_reminders.logins where id=req.id and binding=req.binding and state='approved'
    and expires>clock_timestamp();
  if not found then return elapsed; end if;
  state_data:=public.a101_service('issue',jsonb_build_object('id',uid,'digest',args->>'sessionDigest'));
  if state_data is null then return elapsed; end if;
  return state_data || '{"ok":true,"status":"approved"}'::jsonb;
end $$;

create function public.a101_student_access(op text,args jsonb)
returns jsonb language sql security invoker set search_path='' as $$
  select a101_reminders.access(op,args);
$$;
revoke all on function a101_reminders.access(text,jsonb),public.a101_student_access(text,jsonb),
  a101_reminders.account(text,text,jsonb),a101_reminders.purge_access() from public,anon,authenticated,service_role;
grant execute on function a101_reminders.access(text,jsonb),public.a101_student_access(text,jsonb),
  a101_reminders.account(text,text,jsonb) to service_role;

-- Only the student token can be used. Never put the URL, message or response in logs.
create or replace function a101_reminders.telegram(method text, payload jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
  token text;
  code int;
  answer jsonb;
begin
  if method is null or method not in ('getMe','getWebhookInfo','setWebhook','setMyCommands','sendMessage','answerCallbackQuery') then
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


-- The public start ticket cannot be used as an approval. A separate random
-- button nonce is issued only to the paired private chat, after starting.
create function a101_reminders.start_login(sender bigint, request_id uuid) returns void
language plpgsql set search_path='' as $$
declare
  link uuid;
  req a101_reminders.logins;
begin
  select binding into link from a101_reminders.settings where chat_id=sender and allow_login for update;
  update a101_reminders.logins set binding=link, state=case when link is null then 'denied' else 'asked' end,
    nonce=case when link is not null then replace(gen_random_uuid()::text,'-','') end
    where id=request_id and expires>clock_timestamp() and state='new' returning * into req;
  if not found then
    perform a101_reminders.notify(sender,'Запрос уже открыт или устарел. При необходимости начните вход заново на сайте.');
  elsif link is null then
    perform a101_reminders.notify(sender,
      'Вход через этот чат выключен. Сначала войдите на сайте по паролю. В «Моём обучении» подключите Telegram и разрешите вход в настройках напоминаний.',
      'Открыть настройки','https://cosmiksoul.github.io/analytics-101/personal.html#reminders');
  else
    perform a101_reminders.telegram('sendMessage',jsonb_build_object(
      'chat_id',sender,'protect_content',true,
      'text',E'Вход в «Аналитику 101» на другом устройстве\n\nКод на экране сайта должен быть '||req.match_code||
        E'.\n\nПодтвердите, только если сами начали вход на cosmiksoul.github.io/analytics-101/ и код совпадает. Если ссылку прислал кто-то другой, отклоните запрос. Он действует 5 минут с момента создания.',
      'link_preview_options',jsonb_build_object('is_disabled',true),
      'reply_markup',jsonb_build_object('inline_keyboard',jsonb_build_array(jsonb_build_array(
        jsonb_build_object('text','Код совпадает, войти','callback_data','approve:'||req.nonce),
        jsonb_build_object('text','Отклонить','callback_data','deny:'||req.nonce))))));
  end if;
end $$;

create function a101_reminders.decide_login(sender bigint, command text, ticket_code text) returns void
language plpgsql set search_path='' as $$
declare
  link uuid;
  reply text := 'Запрос уже закрыт или устарел.';
begin
  if ticket_code is null or ticket_code !~ '^[0-9a-f]{32}:[0-9-]{1,30}$' then return; end if;
  select binding into link from a101_reminders.settings where chat_id=sender and allow_login for update;
  update a101_reminders.logins set nonce=null,state=case when command='approve' then 'approved' else 'denied' end
    where binding=link and state='asked' and expires>clock_timestamp()
      and nonce=split_part(ticket_code,':',1);
  if found then
    reply:=case when command='approve' then 'Вход подтверждён. Вернитесь в браузер, где начинали вход.'
      else 'Запрос отклонён.' end;
  end if;
  -- A stale callback or a Telegram timeout must not roll back a decision.
  begin
    perform a101_reminders.telegram('answerCallbackQuery',jsonb_build_object(
      'callback_query_id',split_part(ticket_code,':',2),'text',reply,'show_alert',true));
  exception when others then null;
  end;
end $$;
revoke all on function a101_reminders.start_login(bigint,uuid),a101_reminders.decide_login(bigint,text,text)
  from public,anon,authenticated,service_role;

-- Keep the original service_role grants, session checks and webhook replay protection.
create or replace function a101_reminders.incoming(hook_key text, sender bigint, event_id bigint, command text, ticket_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  s a101_reminders.settings;
  pin_code text;
  destination uuid;
  cabinet constant text := 'https://cosmiksoul.github.io/analytics-101/personal.html#reminders';
begin
  if event_id is null or event_id<0 or sender is null or sender<=0
    or command is null or command not in ('start','stop','continue','transfer','approve','deny')
    or (command in ('continue','transfer','stop') and coalesce(ticket_code,'')<>'')
    or hook_key is null or hook_key !~ '^[0-9a-f]{32}$'
    or not exists (select 1 from vault.decrypted_secrets
                   where name='a101_student_webhook' and decrypted_secret=hook_key) then
    return '{}';
  end if;
  update a101_reminders.bot set recent_updates=array_prepend(event_id,recent_updates[1:63])
    where singleton and not event_id=any(recent_updates);
  if not found then return '{}'; end if;
  if command='transfer' then
    perform a101_reminders.notify(sender,
      E'Разовый перенос без регистрации\n\nОткройте учебник в том браузере, где сохранился прогресс. Выберите «Перенести через Telegram» и следуйте подсказкам.\n\nЕсли Telegram открыл встроенный браузер, скопируйте ссылку в обычный браузер с прогрессом.',
      'Открыть перенос','https://cosmiksoul.github.io/analytics-101/index.html#transfer');
  elsif command in ('approve','deny') then
    perform a101_reminders.decide_login(sender,command,ticket_code);
  elsif command='start' and ticket_code ~ '^(login|transfer)_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
    if starts_with(ticket_code,'login_') then
      perform a101_reminders.start_login(sender,split_part(ticket_code,'_',2)::uuid);
    else
      update a101_reminders.transfers set receipt=gen_random_uuid()
        where id=split_part(ticket_code,'_',2)::uuid and receipt is null and expires>clock_timestamp()
        returning receipt into destination;
      if found then
        perform a101_reminders.notify(sender,
          E'Откройте ссылку в нужном браузере на новом устройстве. Введите код с первого экрана и проверьте данные перед объединением. Код не присылайте в этот чат.\n\nСсылка одноразовая и действует 10 минут с начала переноса.',
          'Получить прогресс','https://cosmiksoul.github.io/analytics-101/index.html#receive='||destination);
      else
        perform a101_reminders.notify(sender,'Ссылка уже выдана или устарела. Проверьте предыдущие сообщения или начните заново через /transfer.');
      end if;
    end if;
  elsif command='stop' then
    delete from a101_reminders.settings where chat_id=sender or pending_chat=sender;
    perform a101_reminders.notify(sender,'Напоминания и вход через Telegram отключены. Чат отвязан.');
  elsif command='continue' then
    -- Serialize against unlink. Only a confirmed chat can read its owner's
    -- latest position, independently of the automatic delivery schedule.
    select * into s from a101_reminders.settings where chat_id=sender for update;
    if not found then
      perform a101_reminders.notify(sender,
        'Сначала подключите Telegram в «Моём обучении». После привязки отправьте /continue.',
        'Открыть кабинет',cabinet);
    elsif not a101_reminders.remind(s.chat_id,(select data from a101.accounts where owner=s.owner)) then
      perform a101_reminders.notify(s.chat_id,
        'Все уроки выбранного маршрута пройдены. Можно перейти к практике или выбрать следующий маршрут.',
        'Открыть практику','https://cosmiksoul.github.io/analytics-101/practice.html');
    end if;
  elsif exists(select 1 from a101_reminders.settings where chat_id=sender) then
    perform a101_reminders.notify(sender,'Чат подключён. Отправьте /continue, чтобы получить ссылку на урок. Для разового переноса прогресса отправьте /transfer. Для отключения отправьте /stop.',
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

-- The running bot can refresh its menu without changing its webhook or cron job.
create or replace function a101_reminders.install_commands() returns void
language plpgsql set search_path='' as $$
begin
  perform a101_reminders.telegram('setMyCommands',
    '{"scope":{"type":"all_private_chats"},"commands":[
      {"command":"continue","description":"Продолжить обучение с последнего урока"},
      {"command":"transfer","description":"Перенести прогресс на другое устройство"},
      {"command":"start","description":"Подключить напоминания в кабинете"},
      {"command":"stop","description":"Отключить напоминания и отвязать Telegram"}
    ]}');
end $$;
revoke all on function a101_reminders.install_commands() from public,anon,authenticated,service_role;

create or replace function a101_reminders.configure(project_ref text) returns text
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
  perform a101_reminders.install_commands();
  perform a101_reminders.telegram('setWebhook',jsonb_build_object(
    'url',target,'allowed_updates',jsonb_build_array('message','callback_query'),'max_connections',1,'secret_token',hook_key));
  perform cron.schedule('a101-student-reminders','* * * * *','select a101_reminders.send_due()');
  perform cron.schedule('a101-purge-access','* * * * *','select a101_reminders.purge_access()');
  return username_value;
end $$;
