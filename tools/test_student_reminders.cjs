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
  'select public.a101_student_account($1,$2,$3::jsonb)',[proof,action,JSON.stringify(input)]);
const hook=(id,cmd,ticket='',chat=123,key='a'.repeat(32))=>scalar(
  'select public.a101_student_message($1,$2,$3,$4,$5)',[key,chat,id,cmd,ticket]);
const messages=()=>scalar('select count(*)::int from extensions.outbox');
const last=()=>scalar('select body from extensions.outbox order by id desc limit 1');
async function test(){
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema a101; create schema vault; create schema extensions; create schema cron;
    create table a101.accounts(owner uuid primary key default gen_random_uuid(), data jsonb default '{}');
    create table a101.devices(owner uuid references a101.accounts on delete cascade, digest text, expires timestamptz);
    with a as (insert into a101.accounts default values returning owner)
      insert into a101.devices select owner,'reader',now()+interval '1 day' from a;
    with a as (insert into a101.accounts default values returning owner)
      insert into a101.devices select owner,'other',now()+interval '1 day' from a;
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
      if method='sendMessage' then insert into extensions.outbox(body) values($2::jsonb); end if;
      answer:=case method when 'getMe' then '{"username":"student_bot"}'::jsonb
        when 'getWebhookInfo' then '{"url":""}'::jsonb else 'true'::jsonb end;
      return query select result,jsonb_build_object('ok',result=200,'result',answer)::text from extensions.statuses;
    end $$;
  `);
  await db.exec(fs.readFileSync(path.join(root,'migrations',migration),'utf8'));
  const cmd=fs.readdirSync(path.join(root,'migrations')).find(n=>n.endsWith('_student_continue.sql'));
  await db.exec(fs.readFileSync(path.join(root,'migrations',cmd),'utf8'));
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
    await assert.rejects(db.exec('select a101_reminders.send_due()'),/permission denied/);
    await assert.rejects(db.exec('select a101_reminders.install_commands()'),/permission denied/);
    await assert.rejects(db.exec(configure),/permission denied/);
    if(role!=='service_role'){
      await assert.rejects(account('link'),/permission denied/);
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
  assert.deepEqual(await account('save',prefs),{linked:true,...prefs});
  await db.exec('reset role');
  const due=()=>scalar('select a101_reminders.send_due()');
  assert.equal(await due(),0);
  assert.equal((await account('test')).linked,true);
  assert.equal((await account('test')).error,'limit');
  const force=()=>db.exec("update a101_reminders.settings set next_at=now(), last_day=null");
  await db.exec(`update a101.accounts set data='{"last":"da-3-2#check#","mark/da-1-1":1}'`);
  await force();
  assert.equal(await due(),1);
  const notice=await last();
  assert.equal(notice.chat_id,123);
  assert.equal(notice.reply_markup.inline_keyboard[0][0].url,'https://cosmiksoul.github.io/analytics-101/da-3-2-join.html#check');
  assert.ok(!JSON.stringify(notice).includes('mark/'));
  const schedule=()=>scalar("select to_jsonb(s) from a101_reminders.settings s where chat_id=123");
  const saved=await schedule();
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
  await hook(18,'continue');
  assert.ok((await button()).endsWith('/personal.html#reminders'));
  assert.deepEqual(await account('status'),{linked:false});
  await pair(5);
  assert.deepEqual(await account('unlink'),{linked:false});
  await pair(6);
  await db.exec("delete from a101.accounts");
  assert.equal(await scalar("select count(*)::int from a101_reminders.settings"),0);
  console.log('Student reminders · pairing, private schedule, DST, latest progress, retries, block, stop, deletion OK');
}
test().catch(e=>{console.error(e.message,e.detail,e.where,e.stack);process.exitCode=1;}).finally(()=>db.close());
