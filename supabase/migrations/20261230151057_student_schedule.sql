-- One editable message per confirmed pairing. Expired or superseded buttons
-- cannot change the live settings, even if the same chat is paired again.
create unlogged table a101_reminders.schedule_drafts (
  binding uuid primary key references a101_reminders.settings(binding) on delete cascade,
  message_id bigint not null,
  nonce text not null,
  actions text[] not null,
  expires timestamptz not null,
  weekdays int[] not null,
  local_time time not null,
  zone text not null,
  pending_hour int,
  saved_days int[] not null,
  saved_time time not null,
  saved_zone text not null
);
create index student_schedule_expiry on a101_reminders.schedule_drafts(expires);
alter table a101_reminders.schedule_drafts enable row level security;
create policy no_client_schedule on a101_reminders.schedule_drafts for all to public using(false) with check(false);
revoke all on a101_reminders.schedule_drafts from public,anon,authenticated,service_role;

create or replace function a101_reminders.purge_access() returns void language sql set search_path='' as $$
  delete from a101_reminders.logins where expires<=now();
  delete from a101_reminders.transfers where expires<=now();
  delete from a101_reminders.schedule_drafts where expires<=now();
$$;

-- Give buttons compact IDs instead of sending timezone names as callback data.
create function a101_reminders.schedule_zones()
returns table(id int,region_id int,region text,zone text)
language sql stable set search_path='' as $$
  select row_number() over(order by name collate "C")::int,
    dense_rank() over(order by split_part(name,'/',1) collate "C")::int,
    split_part(name,'/',1),name
  from pg_timezone_names
  where name='UTC' or name ~ '^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/';
$$;
revoke all on function a101_reminders.schedule_zones() from public,anon,authenticated,service_role;

create or replace function a101_reminders.telegram(method text, payload jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
  token text;
  code int;
  answer jsonb;
begin
  if method is null or method not in ('getMe','getWebhookInfo','setWebhook','setMyCommands','sendMessage','answerCallbackQuery','editMessageText') then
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

-- The nonce belongs to this version of the draft. No personal identifiers
-- or raw time-zone names are needed in the Telegram button payload.
create function a101_reminders.schedule_button(nonce text, label text, verb text)
returns jsonb language sql immutable strict set search_path='' as $$
  select jsonb_build_object('text',label,'callback_data','sched:'||nonce||':'||verb);
$$;

create function a101_reminders.schedule_view(d a101_reminders.schedule_drafts,
                                             s a101_reminders.settings, screen text)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  days constant text[]:=array['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  dirty boolean:=(d.weekdays,d.local_time,d.zone) is distinct from (s.weekdays,s.local_time,s.zone);
  prompt text;
  chosen text;
  buttons jsonb:='[]';
  line jsonb:='[]';
  columns_per_row int:=2;
  idx int;
  mins int;
  item record;
  region_no int;
  page_no int;
  total int;
begin
  if screen in ('main','saved') then
    select string_agg(days[n],', ' order by n) into chosen
      from generate_series(1,7) n where n=any(d.weekdays);
    prompt:=case when s.next_at is null then 'Напоминания выключены' else 'Напоминания включены' end ||
      E'\n\n'||coalesce(chosen,'Дни не выбраны')||' · '||to_char(d.local_time,'HH24:MI')||E'\n'||d.zone;
    if dirty then
      prompt:=prompt||E'\n\nЭто черновик. Нажмите «Сохранить», чтобы применить изменения.';
    elsif s.next_at is not null then
      prompt:=prompt||E'\n\nБлижайшее напоминание — '||to_char(s.next_at at time zone s.zone,'DD.MM.YYYY в HH24:MI')||'.';
    end if;
    if screen='saved' then return jsonb_build_object('text',prompt); end if;
    prompt:=prompt||E'\n\nНажмите на день, чтобы добавить или убрать его.'||
      case when s.next_at is null then E'\nВключить напоминания — /resume.' else E'\nПриостановить — /pause.' end;
    for idx in 1..7 loop
      line:=line||a101_reminders.schedule_button(d.nonce,
        case when idx=any(d.weekdays) then '✓ ' else '' end||days[idx],'d'||idx);
      if idx in (4,7) then
        buttons:=buttons||jsonb_build_array(line);
        line:='[]';
      end if;
    end loop;
    buttons:=buttons||jsonb_build_array(
      jsonb_build_array(a101_reminders.schedule_button(d.nonce,'Время','time'),
                        a101_reminders.schedule_button(d.nonce,'Часовой пояс','zone')),
      jsonb_build_array(a101_reminders.schedule_button(d.nonce,'Сохранить','save'),
                        a101_reminders.schedule_button(d.nonce,'Отмена','cancel')));
  elsif screen='time' then
    prompt:='Выберите час занятия в 24-часовом формате.'||E'\nЧасовой пояс — '||d.zone||'.';
    columns_per_row:=6;
    for idx in 0..23 loop
      line:=line||a101_reminders.schedule_button(d.nonce,lpad(idx::text,2,'0'),'h'||idx);
    end loop;
  elsif screen='minutes' then
    prompt:='Выберите минуты.';
    for idx in 0..3 loop
      line:=line||a101_reminders.schedule_button(d.nonce,
        lpad(d.pending_hour::text,2,'0')||':'||lpad((idx*15)::text,2,'0'),'m'||(idx*15));
    end loop;
  elsif screen='more' then
    prompt:='Выберите диапазон минут.';
    columns_per_row:=3;
    for idx in 0..5 loop
      line:=line||a101_reminders.schedule_button(d.nonce,idx||'0–'||idx||'9','t'||idx);
    end loop;
  elsif screen ~ '^t[0-5]$' then
    prompt:='Выберите точное время занятия.';
    for idx in 0..9 loop
      mins:=right(screen,1)::int*10+idx;
      line:=line||a101_reminders.schedule_button(d.nonce,
        lpad(d.pending_hour::text,2,'0')||':'||lpad(mins::text,2,'0'),'m'||mins);
    end loop;
  elsif screen='zone' then
    prompt:='Выберите часовой пояс.'||E'\nСейчас выбран '||d.zone||'.';
    for item in
      select distinct on (c.pos) x.id,c.city from (values
        (1,'Минск','Europe/Minsk'),(2,'Москва','Europe/Moscow'),
        (3,'Варшава','Europe/Warsaw'),(4,'Киев','Europe/Kyiv'),
        (5,'Алматы','Asia/Almaty'),(6,'Тбилиси','Asia/Tbilisi'),(7,'UTC','UTC')
      ) as c(pos,city,zone)
      join a101_reminders.schedule_zones() x
        on x.zone=c.zone or (c.zone='Europe/Kyiv' and x.zone='Europe/Kiev')
      order by c.pos,(x.zone=c.zone) desc
    loop
      line:=line||a101_reminders.schedule_button(d.nonce,item.city,'z'||item.id);
    end loop;
  elsif screen='regions' then
    prompt:='Выберите регион. Часовые пояса внутри региона перечислены по алфавиту.';
    for item in
      select distinct x.region_id,x.region from a101_reminders.schedule_zones() x order by x.region
    loop
      line:=line||a101_reminders.schedule_button(d.nonce,
        case item.region when 'Europe' then 'Европа' when 'Asia' then 'Азия'
          when 'America' then 'Америка' when 'Africa' then 'Африка' when 'Australia' then 'Австралия'
          when 'Atlantic' then 'Атлантика' when 'Pacific' then 'Тихий океан'
          when 'Indian' then 'Индийский океан' when 'Antarctica' then 'Антарктида'
          when 'Arctic' then 'Арктика' else item.region end,'r'||item.region_id||'_0');
    end loop;
  elsif screen ~ '^r[0-9]{1,6}_[0-9]{1,6}$' then
    region_no:=substr(split_part(screen,'_',1),2)::int;
    page_no:=split_part(screen,'_',2)::int;
    for item in
      select x.id,x.region,x.zone,count(*) over () as num
      from a101_reminders.schedule_zones() x where x.region_id=region_no
      order by x.id limit 12 offset page_no*12
    loop
      total:=item.num;
      prompt:=item.region||' · '||(page_no+1)||' из '||((total+11)/12)||E'\nВыберите часовой пояс.';
      line:=line||a101_reminders.schedule_button(d.nonce,
        replace(regexp_replace(item.zone,'^[^/]+/',''),'_',' '),'z'||item.id);
    end loop;
  end if;

  if screen<>'main' then
    -- Pack the choices into rows, then keep navigation separate.
    for item in
      select jsonb_agg(b order by n) as cells from jsonb_array_elements(line) with ordinality e(b,n)
      group by (n-1)/columns_per_row order by (n-1)/columns_per_row
    loop
      buttons:=buttons||jsonb_build_array(item.cells);
    end loop;
    line:='[]';
    if screen='minutes' then
      line:=line||a101_reminders.schedule_button(d.nonce,'Другое время','more');
    elsif screen='zone' then
      line:=line||a101_reminders.schedule_button(d.nonce,'Все регионы','regions');
    elsif region_no is not null then
      if page_no>0 then
        line:=line||a101_reminders.schedule_button(d.nonce,'←','r'||region_no||'_'||(page_no-1));
      end if;
      line:=line||a101_reminders.schedule_button(d.nonce,'Регионы','regions');
      if total>(page_no+1)*12 then
        line:=line||a101_reminders.schedule_button(d.nonce,'→','r'||region_no||'_'||(page_no+1));
      end if;
    end if;
    if jsonb_array_length(line)>0 then buttons:=buttons||jsonb_build_array(line); end if;
    buttons:=buttons||jsonb_build_array(jsonb_build_array(
      a101_reminders.schedule_button(d.nonce,'‹ К расписанию','main')));
  end if;
  return jsonb_build_object('text',coalesce(prompt,'Выберите другой раздел.'),
    'reply_markup',jsonb_build_object('inline_keyboard',buttons));
end $$;
revoke all on function a101_reminders.schedule_button(text,text,text),
  a101_reminders.schedule_view(a101_reminders.schedule_drafts,a101_reminders.settings,text)
  from public,anon,authenticated,service_role;

-- Keep transport errors for an expired callback from undoing a saved schedule.
create function a101_reminders.schedule_ack(query_id text, notice text default '') returns void
language plpgsql set search_path='' as $$
begin
  perform a101_reminders.telegram('answerCallbackQuery',jsonb_build_object(
    'callback_query_id',query_id,'text',notice,'show_alert',notice<>''));
exception when others then null;
end $$;

create function a101_reminders.schedule_chat(sender bigint, command text, ticket_code text) returns void
language plpgsql set search_path='' as $$
declare
  s a101_reminders.settings;
  d a101_reminders.schedule_drafts;
  query_id text;
  verb text;
  screen text:='main';
  weekday int;
  selected_zone text;
  payload jsonb;
  sent jsonb;
  final_text text;
  expired constant text:='У этого меню истёк срок действия. Отправьте /schedule ещё раз.';
begin
  if command='sched' then
    if coalesce(ticket_code,'') !~ '^[0-9a-f]{32}:[a-z][a-z0-9_]{0,17}:[0-9-]{1,30}:[1-9][0-9]{0,9}$' then return; end if;
    query_id:=split_part(ticket_code,':',3);
    verb:=split_part(ticket_code,':',2);
  elsif command is distinct from 'schedule' then return;
  end if;

  -- Same lock order as pause/resume, delivery, unlink and cabinet updates.
  select * into s from a101_reminders.settings where chat_id=sender for update;
  if s.chat_id is null then
    if command='schedule' then
      perform a101_reminders.notify(sender,
        'Сначала привяжите этот чат к аккаунту в «Моём обучении». После привязки отправьте /schedule.',
        'Открыть кабинет','https://cosmiksoul.github.io/analytics-101/personal.html#reminders');
    else
      perform a101_reminders.schedule_ack(query_id,expired);
    end if;
    return;
  end if;

  if command='schedule' then
    d.binding:=s.binding;
    d.weekdays:=s.weekdays;
    d.local_time:=s.local_time;
    d.zone:=s.zone;
    d.saved_days:=s.weekdays;
    d.saved_time:=s.local_time;
    d.saved_zone:=s.zone;
  else
    select * into d from a101_reminders.schedule_drafts
      where binding=s.binding and message_id=split_part(ticket_code,':',4)::bigint
        and nonce=split_part(ticket_code,':',1) and expires>clock_timestamp()
        and verb=any(actions) for update;
    if not found then
      perform a101_reminders.schedule_ack(query_id,expired);
      return;
    end if;
    if verb='cancel' then
      final_text:='Изменения отменены. Чтобы открыть расписание, отправьте /schedule.';
    elsif (d.saved_days,d.saved_time,d.saved_zone) is distinct from (s.weekdays,s.local_time,s.zone) then
      final_text:='Расписание уже изменилось в кабинете. Черновик не сохранён. Откройте /schedule заново.';
    elsif verb='save' then
      if (d.weekdays,d.local_time,d.zone) is distinct from (s.weekdays,s.local_time,s.zone) then
        -- A pause or resume during editing wins. Only recalculate an active schedule.
        update a101_reminders.settings set weekdays=d.weekdays,local_time=d.local_time,zone=d.zone,
          failures=0,next_at=case when s.next_at is not null then
            a101_reminders.next_time(d.weekdays,d.local_time,d.zone,clock_timestamp(),s.last_day) end
          where binding=d.binding returning * into s;
      end if;
      final_text:='Расписание сохранено.'||E'\n\n'||
        (a101_reminders.schedule_view(d,s,'saved')->>'text')||
        E'\n\nИзменить — /schedule. '||case when s.next_at is null
          then 'Включить напоминания — /resume.' else 'Приостановить — /pause.' end;
    elsif verb ~ '^d[1-7]$' then
      weekday:=right(verb,1)::int;
      if weekday=any(d.weekdays) then
        if cardinality(d.weekdays)=1 then
          perform a101_reminders.schedule_ack(query_id,'Оставьте хотя бы один день. Чтобы отключить напоминания, отправьте /pause.');
          return;
        end if;
        d.weekdays:=array_remove(d.weekdays,weekday);
      else
        d.weekdays:=array(select n from unnest(array_append(d.weekdays,weekday)) n order by n);
      end if;
    elsif verb ~ '^h([0-9]|1[0-9]|2[0-3])$' then
      d.pending_hour:=substr(verb,2)::int;
      screen:='minutes';
    elsif verb ~ '^m([0-9]|[1-5][0-9])$' and d.pending_hour is not null then
      d.local_time:=make_time(d.pending_hour,substr(verb,2)::int,0);
      d.pending_hour:=null;
    elsif verb ~ '^z[0-9]+$' then
      select z.zone into selected_zone from a101_reminders.schedule_zones() z where z.id=substr(verb,2)::int;
      if selected_zone is null then
        perform a101_reminders.schedule_ack(query_id,expired);
        return;
      end if;
      d.zone:=selected_zone;
    else
      -- Navigation is limited to buttons actually displayed on the previous screen.
      screen:=verb;
      if screen='main' then d.pending_hour:=null; end if;
    end if;
  end if;

  if final_text is not null then
    delete from a101_reminders.schedule_drafts where binding=d.binding;
    payload:=jsonb_build_object('text',final_text,'reply_markup','{"inline_keyboard":[]}'::jsonb);
  else
    d.nonce:=replace(gen_random_uuid()::text,'-','');
    d.expires:=clock_timestamp()+interval '15 minutes';
    payload:=a101_reminders.schedule_view(d,s,screen);
    d.actions:=array(select split_part(b->>'callback_data',':',3)
      from jsonb_array_elements(payload->'reply_markup'->'inline_keyboard') as rows_of_buttons(row_data)
      cross join lateral jsonb_array_elements(row_data) as keys(b));
  end if;

  payload:=payload||jsonb_build_object('chat_id',sender);
  if command='schedule' then
    sent:=a101_reminders.telegram('sendMessage',payload||'{"protect_content":true}'::jsonb);
    d.message_id:=(sent->>'message_id')::bigint;
    delete from a101_reminders.schedule_drafts where binding=d.binding;
    insert into a101_reminders.schedule_drafts select d.*;
  else
    if final_text is null then
      update a101_reminders.schedule_drafts set
        weekdays=d.weekdays,local_time=d.local_time,zone=d.zone,pending_hour=d.pending_hour,
        expires=d.expires,nonce=d.nonce,actions=d.actions where binding=d.binding;
    end if;
    perform a101_reminders.telegram('editMessageText',payload||jsonb_build_object('message_id',d.message_id));
    perform a101_reminders.schedule_ack(query_id);
  end if;
exception when sqlstate 'P0403' then
  -- Opening the editor cannot authorize unlinking a chat.
  null;
end $$;

revoke all on function a101_reminders.schedule_ack(text,text),
  a101_reminders.schedule_chat(bigint,text,text) from public,anon,authenticated,service_role;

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
    or command is null or command not in ('start','stop','pause','resume','schedule','sched','continue','transfer','approve','deny')
    or (command in ('continue','transfer','stop','pause','resume','schedule') and coalesce(ticket_code,'')<>'')
    or hook_key is null or hook_key !~ '^[0-9a-f]{32}$'
    or not exists (select 1 from vault.decrypted_secrets
                   where name='a101_student_webhook' and decrypted_secret=hook_key) then
    return '{}';
  end if;
  update a101_reminders.bot set recent_updates=array_prepend(event_id,recent_updates[1:63])
    where singleton and not event_id=any(recent_updates);
  if not found then return '{}'; end if;
  if command in ('schedule','sched') then
    perform a101_reminders.schedule_chat(sender,command,ticket_code);
  elsif command='transfer' then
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
          E'\n\nВозобновить напоминания — /resume. Изменить расписание — /schedule.',
          'Расписание на сайте',cabinet);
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
          E'\n\nИзменить расписание — /schedule. Приостановить напоминания — /pause.',
          'Расписание на сайте',cabinet);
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
    perform a101_reminders.notify(sender,'Чат подключён. Отправьте /continue, чтобы получить ссылку на урок. Для разового переноса прогресса отправьте /transfer. Посмотреть и изменить расписание можно через /schedule. Команда /pause приостановит напоминания, /resume возобновит их, а /stop отвяжет чат.',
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
      {"command":"schedule","description":"Посмотреть и изменить расписание напоминаний"},
      {"command":"pause","description":"Приостановить напоминания и сохранить привязку"},
      {"command":"resume","description":"Возобновить напоминания по сохранённому расписанию"},
      {"command":"stop","description":"Отвязать чат и отключить вход и напоминания"}
    ]}');
end $$;
revoke all on function a101_reminders.install_commands() from public,anon,authenticated,service_role;
