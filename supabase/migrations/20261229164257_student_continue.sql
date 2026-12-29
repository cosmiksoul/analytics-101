-- Keep the original service_role grants, session checks and webhook replay protection.
create or replace function a101_reminders.incoming(hook_key text, sender bigint, event_id bigint, command text, ticket_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  s a101_reminders.settings;
  pin_code text;
  cabinet constant text := 'https://cosmiksoul.github.io/analytics-101/personal.html#reminders';
begin
  if event_id is null or event_id<0 or sender is null or sender<=0
    or command is null or command not in ('start','stop','continue')
    or (command='continue' and coalesce(ticket_code,'')<>'')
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
    perform a101_reminders.notify(sender,'Чат подключён. Отправьте /continue, чтобы получить ссылку на урок. Для отключения отправьте /stop.',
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
create function a101_reminders.install_commands() returns void
language plpgsql set search_path='' as $$
begin
  perform a101_reminders.telegram('setMyCommands',
    '{"scope":{"type":"all_private_chats"},"commands":[
      {"command":"continue","description":"Продолжить обучение с последнего урока"},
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
    'url',target,'allowed_updates',jsonb_build_array('message'),'max_connections',1,'secret_token',hook_key));
  perform cron.schedule('a101-student-reminders','* * * * *','select a101_reminders.send_due()');
  return username_value;
end $$;
