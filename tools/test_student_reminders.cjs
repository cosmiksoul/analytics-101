// Node 24 + @electric-sql/pglite. All accounts, secrets and Telegram responses are local.
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../supabase');
const migration=fs.readdirSync(path.join(root,'migrations')).find(n=>n.endsWith('_student_reminders.sql'));
const db=new PGlite();
const scalar=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
const account=(action,input={},proof='reader')=>scalar(
  'select public.a101_student_account($1,$2,$3::jsonb)',[proof.padEnd(64,'0'),action,JSON.stringify(input)]);
const hook=(id,cmd,ticket='',chat=123,key='a'.repeat(32))=>scalar(
  'select public.a101_student_message($1,$2,$3,$4,$5)',[key,chat,id,cmd,ticket]);
const messages=()=>scalar('select count(*)::int from extensions.outbox');
const last=()=>scalar('select body from extensions.outbox order by id desc limit 1');
const access=(op,args={})=>scalar('select public.a101_student_access($1,$2::jsonb)',
  [op,JSON.stringify({bucket:'f'.repeat(64),...args})]);
const apply=suffix=>{
  const dir=path.join(root,'migrations');
  return db.exec(fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(n=>n.endsWith(suffix))),'utf8'));
};
async function test(){
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema vault; create schema extensions; create schema cron;
    create table auth.users(id uuid primary key default gen_random_uuid(), raw_app_meta_data jsonb, email text);
  `);
  await apply('_course_sync.sql');
  await db.exec(`
    insert into auth.users(raw_app_meta_data) values ('{"a101_login":"reader"}'),('{"a101_login":"other"}');
    insert into a101.devices(owner,digest) select owner,rpad(login,64,'0') from a101.accounts;
    create table vault.decrypted_secrets (name text, decrypted_secret text);
    insert into vault.decrypted_secrets values ('a101_student_bot_token','42:abcdefghijklmnopqrstuvwxyz'),
      ('a101_telegram_bot_token','42:abcdefghijklmnopqrstuvwxyz'),('a101_student_webhook',repeat('a',32));
    create function vault.create_secret(text,text) returns void language sql as
      'insert into vault.decrypted_secrets values ($2,$1)';
    create table cron.jobs (name text, schedule text, command text);
    create function cron.schedule(text,text,text) returns void language sql as
      'insert into cron.jobs values ($1,$2,$3)';
    create table extensions.outbox(id serial,body jsonb);
    create table extensions.statuses(result int);
    insert into extensions.statuses values (200);
    create function extensions.http_post(varchar,varchar,varchar) returns table(status int,content text)
    language plpgsql as $$
    declare method text:=split_part($1,'/',5); answer jsonb;
    begin
      if $1 not like 'https://api.telegram.org/bot42:%' or $3<>'application/json' then raise exception 'wrong URL'; end if;
      if method in ('sendMessage','editMessageText') then insert into extensions.outbox(body) values($2::jsonb); end if;
      answer:=case method when 'sendMessage' then '{"message_id":77}'::jsonb
        when 'getMe' then '{"username":"student_bot"}'::jsonb
        when 'getWebhookInfo' then '{"url":""}'::jsonb else 'true'::jsonb end;
      return query select result,jsonb_build_object('ok',result=200,'result',answer)::text from extensions.statuses;
    end $$;
  `);
  await db.exec(fs.readFileSync(path.join(root,'migrations',migration),'utf8'));
  const cmd=fs.readdirSync(path.join(root,'migrations')).find(n=>n.endsWith('_student_continue.sql'));
  await db.exec(fs.readFileSync(path.join(root,'migrations',cmd),'utf8'));
  await apply('_telegram_access.sql');
  await apply('_student_pause.sql');
  await apply('_student_resume.sql');
  await apply('_student_schedule.sql');
  await db.exec(fs.readFileSync(path.join(root,'.temp/reminder_catalog.sql'),'utf8'));
  const configure="select a101_reminders.configure('abcdefghijklmnopqrst')";
  await assert.rejects(db.exec(configure),/separate student bot/);
  await db.exec("update vault.decrypted_secrets set decrypted_secret='55:private' where name='a101_telegram_bot_token'");
  assert.equal(await scalar(configure),'student_bot');
  assert.equal(await scalar('select schedule from cron.jobs'),'* * * * *');
  await db.exec("set time zone 'UTC'");
  const at=(time,zone,after,lastDay=null)=>scalar(
    "select to_char(a101_reminders.next_time(array[1,2,3,4,5,6,7],$1,$2,$3,$4),'YYYY-MM-DD HH24:MI')",
    [time,zone,after,lastDay]);
  assert.equal(await at('09:00','Europe/Minsk','2026-01-01 05:55Z'),'2026-01-01 06:00');
  assert.equal(await at('09:00','Europe/Minsk','2026-01-01 05:55Z','2026-01-01'),'2026-01-02 06:00');
  assert.equal(await at('09:00','Europe/Warsaw','2026-03-28 14:00Z'),'2026-03-29 07:00');
  assert.equal(await at('09:00','Europe/Warsaw','2026-10-24 14:00Z'),'2026-10-25 08:00');
  for(const role of ['anon','authenticated','service_role']){
    await db.exec('set role '+role);
    await assert.rejects(db.exec('select * from a101_reminders.settings'),/permission denied/);
    await assert.rejects(db.exec('select * from a101_reminders.schedule_drafts'),/permission denied/);
    await assert.rejects(db.exec("select a101_reminders.schedule_chat(123,'schedule','')"),/permission denied/);
    await assert.rejects(db.exec('select * from a101_reminders.transfers'),/permission denied/);
    await assert.rejects(db.exec('select * from a101_reminders.logins'),/permission denied/);
    await assert.rejects(db.exec('select a101_reminders.purge_access()'),/permission denied/);
    await assert.rejects(db.exec('select a101_reminders.send_due()'),/permission denied/);
    await assert.rejects(db.exec('select a101_reminders.install_commands()'),/permission denied/);
    await assert.rejects(db.exec(configure),/permission denied/);
    if(role!=='service_role'){
      await assert.rejects(account('link'),/permission denied/);
      await assert.rejects(access('login-start'),/permission denied/);
      await assert.rejects(hook(1,'start'),/permission denied/);
    }
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  assert.deepEqual(await account('status',{},'invalid'),{error:'expired'});
  assert.deepEqual(await account('status'),{linked:false});
  const link=await account('link'),ticket=new URL(link.url).searchParams.get('start');
  assert.ok(link.url.startsWith('https://t.me/student_bot?start='));
  assert.equal((await account('link')).error,'limit');
  await hook(1,'start',ticket,123,'b'.repeat(32));
  await db.exec('reset role');
  assert.equal(await messages(),0);
  await hook(1,'start',ticket);
  await hook(1,'start',ticket);
  assert.equal(await messages(),1);
  const code=(await last()).text.match(/\d{6}/)[0];
  const button=async()=>(await last()).reply_markup.inline_keyboard[0][0].url;
  await hook(10,'continue');
  assert.ok((await button()).endsWith('/personal.html#reminders')); // Code still pending
  await hook(20,'pause');
  assert.match((await last()).text,/пока не привязан/); // Pending pairing must survive.
  await hook(30,'resume');
  assert.match((await last()).text,/пока не привязан/);
  await hook(2,'start',ticket,456);
  assert.doesNotMatch((await last()).text,/\d{6}/);
  assert.equal((await account('confirm',{code},'other')).error,'code');
  assert.equal((await account('confirm',{code:code==='000000'?'000001':'000000'})).error,'code');
  const paired=await account('confirm',{code});
  assert.ok(paired.linked && !paired.enabled);
  const before=await messages();
  await hook(11,'continue','',123,'b'.repeat(32));
  await hook(12,'continue','another_account');
  assert.equal(await messages(),before);
  await hook(13,'continue');
  await hook(13,'continue');
  assert.equal(await messages(),before+1);
  assert.match(await button(),/\/da-1-1-.*\.html$/);
  assert.deepEqual(await account('status'),paired);
  await hook(14,'continue','',456);
  assert.equal((await last()).chat_id,456);
  assert.ok((await button()).endsWith('/personal.html#reminders'));
  assert.equal((await account('confirm',{code})).error,'linked');
  assert.deepEqual(await account('status',{},'other'),{linked:false});
  const prefs={enabled:true,time:'18:30',timezone:'Europe/Warsaw',days:[1,3,5]};
  for(const bad of [{days:[]},{days:[0,7]},{timezone:'Invalid/Region'},{time:'25:60'},{enabled:1}])
    assert.equal((await account('save',{...prefs,...bad})).error,'invalid');
  await db.exec('set role service_role');
  assert.deepEqual(await account('save',prefs),{...paired,...prefs});
  await db.exec('reset role');
  const due=()=>scalar('select a101_reminders.send_due()');
  assert.equal(await due(),0);
  assert.equal((await account('test')).linked,true);
  assert.equal((await account('test')).error,'limit');
  const force=()=>db.exec("update a101_reminders.settings set next_at=now(), last_day=null");
  await db.exec('update extensions.statuses set result=403');
  await hook(27,'pause'); // Failed confirmation still pauses without unlinking.
  assert.deepEqual(await account('status'),{...paired,...prefs,enabled:false});
  await db.exec('update extensions.statuses set result=200');
  await db.exec(`update a101.accounts set data='{"last":"da-3-2#check#","mark/da-1-1":1}'`);
  await force();
  const schedule=()=>scalar("select to_jsonb(s) from a101_reminders.settings s where chat_id=123");
  const active=await schedule();
  await hook(21,'pause','',456);
  assert.match((await last()).text,/пока не привязан/);
  await hook(22,'pause','',123,'b'.repeat(32));
  await hook(23,'pause','extra');
  assert.deepEqual(await schedule(),active);
  const sentBefore=await messages();
  await db.exec('set role service_role');
  await hook(24,'pause');
  await hook(24,'pause');
  await db.exec('reset role');
  assert.equal(await messages(),sentBefore+1);
  assert.match((await last()).text,/приостановлены/);
  assert.match((await last()).text,/\/resume/);
  assert.match((await last()).text,/Вход через Telegram выключен/);
  assert.ok((await button()).endsWith('/personal.html#reminders'));
  assert.deepEqual(await schedule(),{...active,next_at:null});
  assert.equal(await due(),0);
  await hook(25,'pause');
  assert.match((await last()).text,/уже выключены/);
  await hook(26,'continue');
  assert.ok((await button()).endsWith('da-3-2-join.html#check'));
  assert.deepEqual(await account('status'),{...paired,...prefs,enabled:false});
  await hook(31,'resume','',456);
  assert.match((await last()).text,/пока не привязан/);
  await hook(32,'resume','',123,'b'.repeat(32));
  await hook(33,'resume','extra');
  await db.exec('update extensions.statuses set result=403');
  await hook(34,'resume');
  await db.exec('update extensions.statuses set result=200');
  assert.deepEqual(await schedule(),{...active,next_at:null});
  const prior=await messages();
  await db.exec('set role service_role');
  await hook(35,'resume');
  await hook(35,'resume');
  await db.exec('reset role');
  assert.equal(await messages(),prior+1);
  const resumed=await schedule();
  assert.deepEqual(resumed,{...active,next_at:resumed.next_at,failures:0});
  const expected=await scalar(`select to_char(next_at at time zone zone,'DD.MM.YYYY') from a101_reminders.settings
    where chat_id=123 and next_at>now() and extract(isodow from next_at at time zone zone)::int=any(weekdays)
      and (next_at at time zone zone)::time=local_time`);
  assert.ok((await last()).text.includes(expected+' в 18:30 (Europe/Warsaw)'));
  assert.match((await last()).text,/возобновлены/);
  assert.deepEqual(await account('status'),{...paired,...prefs});
  assert.equal(await due(),0);
  // Repeating the command must never displace a queued send or a retry.
  await db.exec("update a101_reminders.settings set next_at=now()+interval '5 minutes',failures=1 where chat_id=123");
  const retry=await schedule();
  await hook(36,'resume');
  assert.match((await last()).text,/уже включены/);
  assert.deepEqual(await schedule(),retry);
  await hook(37,'pause');
  await hook(35,'resume'); // old update delivered again after another pause
  assert.equal((await schedule()).next_at,null);
  // Only today's weekday is selected and a notification already went out today.
  await db.exec(`update a101_reminders.settings set last_day=(now() at time zone zone)::date,
    weekdays=array[extract(isodow from now() at time zone zone)::int],local_time='23:59' where chat_id=123`);
  await hook(38,'resume');
  assert.equal(await scalar(`select (next_at at time zone zone)::date=last_day+7 and failures=0
    from a101_reminders.settings where chat_id=123`),true);
  assert.deepEqual(await account('save',prefs),{...paired,...prefs});
  assert.ok((await schedule()).next_at);
  await hook(24,'pause'); // a replay cannot pause a resumed schedule
  assert.ok((await schedule()).next_at);
  await force();
  assert.equal(await due(),1);
  const notice=await last();
  assert.equal(notice.chat_id,123);
  assert.equal(notice.reply_markup.inline_keyboard[0][0].url,'https://cosmiksoul.github.io/analytics-101/da-3-2-join.html#check');
  assert.ok(!JSON.stringify(notice).includes('mark/'));
  const saved=await schedule();
  await testSchedule(schedule,prefs);
  assert.deepEqual(await schedule(),saved);
  await db.exec('set role service_role');
  await hook(15,'continue');
  await db.exec('reset role');
  assert.equal(await button(),notice.reply_markup.inline_keyboard[0][0].url);
  assert.deepEqual(await schedule(),saved);
  await db.exec(`update a101.accounts set data=data||'{"done/da-3-2":1}'::jsonb`);
  await hook(16,'continue');
  assert.match(await button(),/\/da-3-3-.*\.html$/);
  await db.exec(`update a101.accounts set data=(
      select jsonb_object_agg('done/'||id,1) from a101_reminders.catalog,
      jsonb_array_elements_text(book->'sequence') id)`);
  await hook(17,'continue');
  assert.ok((await button()).endsWith('/practice.html'));
  assert.deepEqual(await schedule(),saved);
  await db.exec("update a101.accounts set data='{}'");
  assert.equal(await due(),0);
  await db.exec('update a101_reminders.settings set next_at=now()');
  assert.equal(await due(),0);
  assert.equal((await account('save',{...prefs,enabled:false})).enabled,false);
  assert.equal(await scalar("select next_at is null from a101_reminders.settings"),true);
  await force();
  await db.exec('update extensions.statuses set result=503');
  assert.equal(await due(),0);
  assert.equal(await scalar("select failures from a101_reminders.settings"),1);
  await force();
  await db.exec('update extensions.statuses set result=403');
  assert.equal(await due(),0);
  assert.deepEqual(await account('status'),{linked:false});
  await db.exec('update extensions.statuses set result=200');
  const pair=async id=>{
    const ticket=new URL((await account('link')).url).searchParams.get('start');
    await hook(id,'start',ticket);
    const code=(await last()).text.match(/\d{6}/)[0];
    assert.ok((await account('confirm',{code})).linked);
  };
  await pair(3);
  await hook(4,'stop');
  await hook(1900,'schedule');
  assert.ok((await button()).endsWith('/personal.html#reminders'));
  assert.deepEqual(await account('status'),{linked:false});
  await hook(39,'resume');
  assert.match((await last()).text,/пока не привязан/);
  assert.deepEqual(await account('status'),{linked:false});
  await hook(18,'continue');
  assert.ok((await button()).endsWith('/personal.html#reminders'));
  assert.deepEqual(await account('status'),{linked:false});
  await pair(5);
  assert.deepEqual(await account('unlink'),{linked:false});
  await pair(6);
  await testAccess();
  await db.exec("delete from a101.accounts");
  assert.equal(await scalar("select count(*)::int from a101_reminders.settings"),0);
  console.log('Student reminders · pairing, private schedule, DST, pause, resume, retries, block, stop, deletion OK');
}
async function testSchedule(schedule,prefs){
  let event=1000;
  const open=()=>hook(++event,'schedule');
  const keys=async()=>(await last()).reply_markup.inline_keyboard.flat().map(b=>b.callback_data).filter(Boolean);
  const button=async verb=>{
    const choices=await keys(), data=choices.find(x=>x.endsWith(':'+verb));
    assert.ok(data,'Missing '+verb+' among '+choices.map(x=>x.split(':')[2]).join(', '));
    assert.match(data,/^sched:[0-9a-f]{32}:[a-z][a-z0-9_]{0,17}$/);
    assert.ok(Buffer.byteLength(data)<=64);
    return data;
  };
  const click=(data,chat=123,message=77)=>hook(++event,'sched',data.slice('sched:'.length)+':12345:'+message,chat);
  const press=async (...steps)=>{for(const verb of steps)await click(await button(verb));};

  // Start with a real reminder already delivered today. Restore the schedule for the delivery tests.
  await db.exec('begin');
  try{
    const original=await schedule(), status=await account('status');
    const countDrafts=()=>scalar('select count(*)::int from a101_reminders.schedule_drafts');
    await hook(++event,'schedule','',123,'b'.repeat(32));
    await hook(++event,'schedule','unexpected');
    assert.equal(await countDrafts(),0);
    await open();
    await press('time','h8','main','save'); // Back without confirming minutes.
    assert.deepEqual(await schedule(),original);
    assert.equal(await countDrafts(),0);
    await open();
    await press('d6');
    const expired=await button('save');
    await db.exec("update a101_reminders.schedule_drafts set expires=now()-interval '1 second'");
    await click(expired);
    assert.deepEqual(await schedule(),original);
    await db.exec('select a101_reminders.purge_access()');
    assert.equal(await countDrafts(),0);
    await open();
    assert.match((await last()).text,/18:30/);
    assert.match((await last()).text,/Europe\/Warsaw/);
    await press('d2','time','h8','m15');
    const cancelled=await button('save');
    assert.deepEqual(await schedule(),original);
    await press('cancel');
    assert.equal(await countDrafts(),0);
    await click(cancelled);
    assert.deepEqual(await schedule(),original);

    await open();
    const toggle=await button('d2');
    await click(toggle.replace(/:d2$/,':m23')); // Not on the current keyboard.
    await click(toggle);
    assert.notEqual(toggle,await button('d2'));
    const save=await button('save');
    await click(toggle); // New update id, old keyboard.
    await click(save,456);
    await click(save,123,88);
    assert.deepEqual(await schedule(),original);
    await click(save);
    assert.deepEqual(await account('status'),{...status,days:[1,2,3,5]});

    // Minute precision and a different time zone while enabled.
    const minsk=await scalar("select id from a101_reminders.schedule_zones() where zone='Europe/Minsk'");
    const beforeTime=await schedule();
    await open();
    await press('time','h7','more','t2','m23','zone','z'+minsk);
    assert.deepEqual(await schedule(),beforeTime);
    await press('save');
    const edited={...status,days:[1,2,3,5],time:'07:23',timezone:'Europe/Minsk'};
    assert.deepEqual(await account('status'),edited);
    assert.equal(await scalar(`select next_at=a101_reminders.next_time(weekdays,local_time,zone,now(),last_day)
      from a101_reminders.settings where chat_id=123`),true);
    assert.equal((await schedule()).last_day,original.last_day);

    // Browse a second page of zones, then leave exactly one weekday selected.
    await hook(++event,'pause');
    await open();
    const europe=await scalar("select region_id from a101_reminders.schedule_zones() where zone='Europe/Minsk'");
    await press('zone','regions','r'+europe+'_0','r'+europe+'_1');
    const zoneKey=(await keys()).find(x=>/:z\d+$/.test(x));
    assert.ok(zoneKey);
    const zone=await scalar("select zone from a101_reminders.schedule_zones() where id=$1",[Number(zoneKey.split(':z')[1])]);
    await click(zoneKey);
    await press('d2','d3','d5','d1'); // Last day cannot be unchecked.
    await press('save');
    assert.deepEqual(await account('status'),{...edited,enabled:false,days:[1],timezone:zone});
    assert.equal((await schedule()).next_at,null);

    // A stale draft cannot silently overwrite newer changes in the cabinet.
    await open();
    await press('d7');
    const stale=await button('save');
    const web=await account('save',{...prefs,time:'15:45'});
    assert.equal(web.time,'15:45');
    await click(stale);
    assert.deepEqual(await account('status'),web);
    await open();
    await press('d6');
    const saveWhilePaused=await button('save');
    await hook(++event,'pause');
    await click(saveWhilePaused);
    assert.deepEqual(await account('status'),{...web,enabled:false,days:[1,3,5,6]});
    await open();
    const beforeUnlink=await button('save');
    await hook(++event,'stop');
    assert.equal(await countDrafts(),0);
    await click(beforeUnlink);
    assert.deepEqual(await account('status'),{linked:false});
    console.log('Telegram /schedule · buttons, preview, save, cancel, stale draft, private chat, time zones, pause OK');
  }finally{await db.exec('rollback');}
}
async function testAccess(){
  let event=100;
  const command=(cmd,data='',chat=123,key)=>hook(++event,cmd,data,chat,key);
  const digest='1'.repeat(64), sessionDigest='2'.repeat(64);
  const start=async()=>{
    const r=await access('login-start',{digest});
    assert.match(r.matchCode,/^\d{6}$/);
    assert.equal(r.url,'https://t.me/student_bot?start=login_'+r.requestId);
    assert.ok(!JSON.stringify(r).includes(digest));
    return r.requestId;
  };
  const poll=(requestId,proof=digest)=>access('login-poll',{requestId,digest:proof,sessionDigest});
  const pair=await account('status');
  const allow=enabled=>account('login-setting',{binding:pair.binding,enabled});
  assert.equal(pair.allowLogin,false);
  const first=await start();
  await command('start','login_'+first);
  assert.deepEqual(await poll(first),{ok:true,status:'denied'});
  assert.equal((await account('login-setting',{binding:pair.binding,enabled:true},'other')).error,'invalid');
  assert.equal((await allow(true)).ok,true);
  const ask=async()=>{
    const id=await start();
    assert.deepEqual(await poll(id),{ok:true,status:'pending'});
    await command('start','login_'+id);
    const card=await last(), buttons=card.reply_markup.inline_keyboard[0];
    assert.equal(card.protect_content,true);
    assert.match(card.text,/\d{6}/);
    assert.doesNotMatch(JSON.stringify(card),/reader|mark\/|done\//);
    const nonce=buttons[0].callback_data.split(':')[1];
    assert.equal(buttons[1].callback_data,'deny:'+nonce);
    assert.notEqual(nonce,id.replaceAll('-',''));
    return {id,ticket:nonce+':10001'};
  };
  const denied=await ask();
  await command('deny',denied.ticket);
  await command('approve',denied.ticket);
  assert.equal((await poll(denied.id)).status,'denied');
  const enabled=await account('save',{enabled:true,days:[2,4],time:'12:00',timezone:'Europe/Minsk'});
  assert.ok(enabled.allowLogin && enabled.enabled);
  await command('pause');
  assert.deepEqual(await account('status'),{...enabled,enabled:false});
  assert.match((await last()).text,/по-прежнему доступен/);
  const yes=await ask();
  await command('resume');
  assert.deepEqual(await account('status'),enabled);
  await command('pause');
  await command('pause'); // a second pause cannot cancel an in-flight login
  await command('approve',yes.ticket,456);
  await command('approve',yes.ticket,123,'f'.repeat(32));
  await command('approve',yes.id.replaceAll('-','')+':1');
  assert.deepEqual(await poll(yes.id),{ok:true,status:'pending'});
  await command('approve',yes.ticket);
  await command('deny',yes.ticket);
  assert.deepEqual(await poll(yes.id,'0'.repeat(64)),{ok:true,status:'expired'});
  const result=await poll(yes.id);
  assert.equal(result.status,'approved');
  assert.equal(result.login,'reader');
  assert.deepEqual(await account('status',{},sessionDigest),{...enabled,enabled:false});
  assert.deepEqual(await poll(yes.id),{ok:true,status:'expired'});
  const abort=await ask();
  assert.ok((await access('login-cancel',{requestId:abort.id,digest})).ok);
  await command('approve',abort.ticket);
  assert.equal((await poll(abort.id)).status,'expired');
  const revoked=await ask();
  await command('approve',revoked.ticket);
  await allow(false);
  await allow(true);
  assert.equal((await poll(revoked.id)).status,'expired');
  const timeout=await ask();
  await db.exec("update a101_reminders.logins set expires=now()-interval '1 second'");
  await command('approve',timeout.ticket);
  assert.equal((await poll(timeout.id)).status,'expired');
  const detached=await ask();
  await command('approve',detached.ticket);
  await command('stop');
  assert.equal((await poll(detached.id)).status,'expired');
  const link=await account('link');
  await command('start',new URL(link.url).searchParams.get('start'));
  const next=await account('confirm',{code:(await last()).text.match(/\d{6}/)[0]});
  assert.notEqual(next.binding,pair.binding);
  assert.equal((await allow(true)).error,'invalid');
  await account('login-setting',{binding:next.binding,enabled:true});
  const pending=await ask();
  await command('approve',pending.ticket);
  assert.equal(await access('reset-login',{id:result.id}),true);
  assert.deepEqual(await account('status',{},sessionDigest),{error:'expired'});
  assert.equal((await poll(pending.id)).status,'expired');
  assert.equal(await scalar('select allow_login from a101_reminders.settings where chat_id=123'),false);

  // The guest chat has no account. Source id and receipt are distinct.
  await command('transfer','',789);
  const url=async()=>(await last()).reply_markup.inline_keyboard[0][0].url;
  assert.match(await url(),/index.html#transfer$/);
  const proof='a'.repeat(64),payload='k'.repeat(400), create=()=>access('transfer-create',{proof,payload});
  const take=(id,p=proof)=>access('transfer-take',{id,proof:p});
  const receipt=async id=>{
    await command('start','transfer_'+id,789);
    const result=await url();
    assert.match(result,/index.html#receive=/);
    assert.ok(!JSON.stringify(await last()).includes(proof) && !result.includes(id));
    return result.split('#receive=')[1];
  };
  const sent=await create();
  assert.equal(sent.url,'https://t.me/student_bot?start=transfer_'+sent.id);
  assert.equal((await take(sent.id)).error,'invalid');
  const to=await receipt(sent.id);
  await command('start','transfer_'+sent.id,123);
  assert.equal((await last()).reply_markup,undefined);
  assert.equal((await take(to,'b'.repeat(64))).error,'invalid');
  assert.equal((await take(sent.id)).error,'invalid');
  assert.deepEqual(await take(to),{ok:true,payload});
  assert.equal((await take(to)).error,'invalid');
  const again=await create(), cancelReceipt=await receipt(again.id);
  await access('transfer-cancel',{id:again.id,proof});
  assert.equal((await take(cancelReceipt)).error,'invalid');
  const old=await receipt((await create()).id);
  await db.exec("update a101_reminders.transfers set expires=now()-interval '1 second'");
  assert.equal((await take(old)).error,'invalid');
  await db.exec('select a101_reminders.purge_access()');
  assert.equal(await scalar('select count(*)::int from a101_reminders.transfers'),0);
  for(let i=0;i<7;i++) assert.equal((await create()).ok,true);
  assert.equal((await create()).error,'limit');
  console.log('Telegram · password opt-in, private approval, single poll, revocation, guest handoff, expiry and limits OK');
}
test().catch(e=>{console.error(e.message,e.detail,e.where,e.stack);process.exitCode=1;}).finally(()=>db.close());
