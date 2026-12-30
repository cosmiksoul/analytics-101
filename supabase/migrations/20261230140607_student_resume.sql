-- Reuse the same local-time schedule as the cabinet. Preserve grants and webhook checks.
create or replace function a101_reminders.incoming(hook_key text, sender bigint, event_id bigint, command text, ticket_code text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  s a101_reminders.settings;
  pin_code text;
  destination uuid;
  scheduled timestamptz;
  cabinet constant text := 'https://cosmiksoul.github.io/analytics-101/personal.html#reminders';
begin
  if event_id is null or event_id<0 or sender is null or sender<=0
    or command is null or command not in ('start','stop','pause','resume','continue','transfer','approve','deny')
    or (command in ('continue','transfer','stop','pause','resume') and coalesce(ticket_code,'')<>'')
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
  elsif command='pause' then
    -- Mirror the cabinet's paused state. Serialize with send_due() and leave
    -- the pairing, login consent and chosen schedule exactly as they were.
    select * into s from a101_reminders.settings where chat_id=sender for update;
    if s.next_at is not null then
      update a101_reminders.settings set next_at=null where owner=s.owner;
    end if;
    begin
      if s.chat_id is null then
        perform a101_reminders.notify(sender,'Этот чат пока не привязан к аккаунту. Напоминания не приходят.',
          'Открыть кабинет',cabinet);
      else
        perform a101_reminders.notify(sender,
          case when s.next_at is null then 'Напоминания уже выключены.' else 'Напоминания приостановлены.' end ||
          E'\n\nЧат и расписание сохранены. Ссылку на урок можно получить по /continue. ' ||
          case when s.allow_login then 'Вход через Telegram по-прежнему доступен.' else 'Вход через Telegram выключен.' end ||
          E'\n\nЧтобы возобновить напоминания по сохранённому расписанию, отправьте /resume.',
          'Открыть расписание',cabinet);
      end if;
    exception when sqlstate 'P0403' then
      -- A blocked confirmation must never turn /pause into /stop.
      null;
    end;
  elsif command='resume' then
    -- Only the linked chat may resume. Serialize with /pause, unlink and send_due().
    -- Keep the exact next_at on repeat, including a pending delivery or retry.
    select * into s from a101_reminders.settings where chat_id=sender for update;
    begin
      if s.chat_id is null then
        perform a101_reminders.notify(sender,
          'Этот чат пока не привязан к аккаунту. Подключите Telegram в «Моём обучении» и настройте расписание.',
          'Открыть кабинет',cabinet);
      else
        scheduled:=s.next_at;
        if scheduled is null then
          scheduled:=a101_reminders.next_time(s.weekdays,s.local_time,s.zone,clock_timestamp(),s.last_day);
          if scheduled is null then
            perform a101_reminders.notify(sender,'Не удалось определить время занятия. Проверьте расписание в кабинете.',
              'Открыть расписание',cabinet);
            return '{}';
          end if;
          update a101_reminders.settings set next_at=scheduled,failures=0 where owner=s.owner;
        end if;
        perform a101_reminders.notify(sender,
          case when s.next_at is null then 'Напоминания возобновлены.' else 'Напоминания уже включены.' end ||
          case when scheduled>clock_timestamp() then
            E'\n\nБлижайшее напоминание — ' || to_char(scheduled at time zone s.zone,'DD.MM.YYYY в HH24:MI') ||
            ' (' || s.zone || ').'
          else E'\n\nВремя ближайшего напоминания уже наступило.' end ||
          E'\n\nЧтобы приостановить напоминания, отправьте /pause.',
          'Изменить расписание',cabinet);
      end if;
    exception when sqlstate 'P0403' then
      -- Roll back the attempted resume if Telegram cannot confirm it to this chat.
      null;
    end;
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
    perform a101_reminders.notify(sender,'Чат подключён. Отправьте /continue, чтобы получить ссылку на урок. Для разового переноса прогресса отправьте /transfer. Команда /pause приостановит напоминания, /resume возобновит их, а /stop отвяжет чат.',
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
      {"command":"pause","description":"Приостановить напоминания и сохранить привязку"},
      {"command":"resume","description":"Возобновить напоминания по сохранённому расписанию"},
      {"command":"stop","description":"Отвязать чат и отключить вход и напоминания"}
    ]}');
end $$;
revoke all on function a101_reminders.install_commands() from public,anon,authenticated,service_role;
