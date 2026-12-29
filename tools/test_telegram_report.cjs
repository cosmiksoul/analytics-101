// Node 24, @electric-sql/pglite@0.6.4. No live database, Telegram or real secrets.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {PGlite} = require('@electric-sql/pglite');
const root = path.join(__dirname,'..','supabase','migrations');
const migration = suffix => fs.readFileSync(path.join(root,fs.readdirSync(root)
  .find(name=>name.endsWith('_'+suffix+'.sql'))),'utf8');

async function test() {
  const db = new PGlite();
  const scalar = async (sql,args=[]) => Object.values((await db.query(sql,args)).rows[0])[0];
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema vault; create schema cron; create schema extensions;
      create table vault.decrypted_secrets (name text, decrypted_secret text);
      create view vault.secrets as select * from vault.decrypted_secrets;
      create function vault.create_secret(text,text) returns void language sql as
        'insert into vault.decrypted_secrets values ($2,$1)';
      create table cron.jobs (name text, schedule text, command text);
      create function cron.schedule(text,text,text) returns void language sql as
        'insert into cron.jobs values ($1,$2,$3)';
      create table extensions.calls (method text, payload jsonb);
      create table extensions.inbox (messages jsonb, status int);
      insert into extensions.inbox values ('[]',200);
      create function extensions.http_post(varchar,varchar,varchar)
      returns table(status int,content text) language plpgsql as $$
      declare method text := split_part($1,'/',5); result jsonb;
      begin
        if $3 <> 'application/json' or $1 not like 'https://api.telegram.org/bot123:%' then
          raise exception 'Unexpected destination';
        end if;
        insert into extensions.calls values (method, $2::jsonb);
        result := case method when 'getMe' then '{"username":"test_bot"}'::jsonb
          when 'getUpdates' then (select messages from extensions.inbox)
          when 'getMyCommands' then '[{"command":"help","description":"Help"}]'::jsonb
          when 'getWebhookInfo' then '{"url":""}'::jsonb
          when 'sendMessage' then '{"message_id":1}'::jsonb end;
        return query select i.status,jsonb_build_object('ok',i.status=200,'result',result)::text
          from extensions.inbox i;
      end $$;
    `);
    await db.exec(migration('course_stats'));
    await db.exec(migration('course_stats_team'));
    await db.exec("insert into a101_usage.counts values (date_trunc('month',now() at time zone 'UTC')::date,'reach1','',23)");
    await db.exec(migration('telegram_report').replace(/^create extension .*;$/gm,''));
    for(const role of ['anon','authenticated','service_role']){
      await db.exec('set role '+role);
      await assert.rejects(db.exec("select a101_bot.report(current_date)"),/permission denied/);
      await assert.rejects(db.exec("select a101_bot.pair_link()"),/permission denied/);
      await assert.rejects(db.exec("select a101_bot.send_yesterday()"),/permission denied/);
      if(role!=='service_role')
        await assert.rejects(db.exec("select public.a101_count(array['signup'],'')"),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec(`set role service_role;
      select public.a101_count(array['day','month','open','reach1','start'],'team-1-1');
      select public.a101_count(array['signup'],'');
      select public.a101_count(array['day'],'');
      select public.a101_count(array['open','reach1'],'da-1-1');`);
    for(const bad of ["array['start'],''", "array['start','open'],'da-1-1'", "array['signup','day'],''"])
      await assert.rejects(db.exec("select public.a101_count("+bad+")"),/Invalid counters/);
    assert.equal(await scalar("select total::int from a101_usage.counts where metric='reach1'"),25);
    await db.exec("reset role; set time zone 'Pacific/Kiritimati'");
    const today="(now() at time zone 'UTC')::date";
    const report = await scalar('select a101_bot.report('+today+')');
    assert.match(report,/Открыли сайт — 2\nСоздали аккаунт — 1\nНачали обучение — 1/);
    assert.equal(await scalar('select a101_bot.send_yesterday()'),false);
    await assert.rejects(db.exec('select a101_bot.pair_link()'),/Configure/);
    await db.exec("insert into vault.decrypted_secrets values ('a101_telegram_bot_token','123:abcdefghijklmnopqrstu')");
    const link = await scalar('select a101_bot.pair_link()');
    assert.match(link,/^https:\/\/t\.me\/test_bot\?start=[0-9a-f-]{36}$/);
    const start='/start '+link.split('=')[1];
    const msg=(text,type='private',id=42)=>({message:{text,chat:{id,type},from:{id,is_bot:false}}});
    const queue = list=>db.query('update extensions.inbox set messages=$1::jsonb',[JSON.stringify(list)]);
    await queue([msg('/start'), msg(start,'group',72), msg('/start other','private',101)]);
    assert.equal(await scalar('select a101_bot.connect()'),false);
    assert.equal(await scalar('select count(*)::int from cron.jobs'),0);
    await queue([msg(start)]);
    assert.equal(await scalar('select a101_bot.connect()'),true);
    await assert.rejects(db.exec('select a101_bot.connect()'),/No active/);
    assert.deepEqual((await db.query('select * from cron.jobs')).rows,[
      {name:'a101-telegram-daily',schedule:'0 6 * * *',command:'select a101_bot.send_yesterday()'}
    ]);
    await db.exec("update extensions.inbox set status=403");
    await assert.rejects(db.exec('select a101_bot.send_yesterday()'),/HTTP 403/);
    await db.exec("update extensions.inbox set status=200");
    assert.equal(await scalar('select a101_bot.send_yesterday()'),true);
    assert.equal(await scalar('select a101_bot.send_yesterday()'),false);
    const sent=(await db.query("select payload from extensions.calls where method='sendMessage'")).rows;
    assert.equal(sent.length,2);
    const yesterday=await scalar("select to_char("+today+"-1,'DD.MM.YYYY')");
    const daily=sent.find(r=>r.payload.text.includes(yesterday)).payload;
    assert.equal(daily.chat_id,42);
    assert.match(daily.text,/Открыли сайт — 0\nСоздали аккаунт — 0\nНачали обучение — 0/);
    assert.deepEqual(Object.keys(daily).sort(),['chat_id','text']);
    await db.exec(migration('telegram_stats_command'));
    assert.equal(await scalar("select a101_bot.configure_stats('abcdefghijklmnopqrst')"),true);
    const hook=await scalar("select payload from extensions.calls where method='setWebhook'");
    assert.equal(hook.url,'https://abcdefghijklmnopqrst.supabase.co/functions/v1/telegram-stats');
    assert.match(hook.secret_token,/^[a-f0-9]{32}$/);
    const menu=await scalar("select payload from extensions.calls where method='setMyCommands'");
    assert.deepEqual(menu.scope,{type:'chat',chat_id:42});
    assert.deepEqual(menu.commands.map(c=>c.command),['help','stats']);
    const stats=(id,sender=42,key=hook.secret_token)=>
      scalar('select public.a101_telegram_stats($1,$2,$3)',[key,sender,id]);
    for(const role of ['anon','authenticated','service_role']){
      await db.exec('set role '+role);
      await assert.rejects(db.exec('select a101_bot.configure_stats(null)'),/permission denied/);
      await assert.rejects(db.exec('select a101_bot.report(current_date)'),/permission denied/);
      await assert.rejects(db.exec('select * from a101_bot.delivery'),/permission denied/);
      if(role!=='service_role')await assert.rejects(stats(3),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    assert.equal(await stats(1,72),false);
    assert.equal(await stats(1,42,'f'.repeat(32)),false);
    assert.equal(await stats(1,42,null),false);
    assert.equal(await stats(1),true);
    assert.equal(await stats(1),false);
    assert.equal(await stats(0),true);
    assert.equal(await stats(1),false);
    await db.exec('reset role');
    const replies=(await db.query("select payload from extensions.calls where method='sendMessage'")).rows;
    assert.equal(replies.length,4);
    const commands=replies.filter(r=>r.payload.text.includes('Данные на'));
    assert.equal(commands.length,2);
    for(const {payload} of commands){
      assert.equal(payload.chat_id,42);
      assert.ok(payload.text.startsWith(report+'\n\nДанные на '));
      assert.match(payload.text,/Данные на \d\d:\d\d UTC\.$/);
    }
    assert.equal(await scalar('select a101_bot.send_yesterday()'),false);
    await db.exec("update extensions.inbox set status=503");
    await assert.rejects(stats(2),/HTTP 503/);
    await db.exec("update extensions.inbox set status=200");
    assert.equal(await stats(2),true);
    assert.equal(await scalar('select a101_bot.configure_stats(null)'),false);
    assert.equal(await stats(3),false);
    console.log('/stats · UTC, private menu, access control, deduplication, retry, disconnect OK');
    console.log('Telegram · UTC, daily counts, isolated pairing, private chat, schedule, rejection, duplicate run OK');
  } finally {await db.close();}
}
test().catch(e=>{console.error(e.message,e.detail,e.where,e.stack);process.exitCode=1;});
