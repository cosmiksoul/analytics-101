// Node 24. No network. Optionally add @electric-sql/pglite to test the migration too.
const { readFileSync, readdirSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => readFileSync(path.join(root,f),'utf8');
const actual = require('../engine/course.json').blocks.flatMap(b=>b.topics.flatMap(t=>t.pages.filter(p=>p.file).map(p=>p.id)));
const team = actual.filter(id=>id.startsWith('team-'));
const outsideTeam = ['team-0-1','team-7-1','team-1-0','team-6-4','team-06-3','team-1-1?path=analyst'];

async function database() {
  const {PGlite} = require('@electric-sql/pglite');
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    const file = readdirSync(path.join(root,'supabase/migrations')).find(f => f.endsWith('_course_stats.sql'));
    await db.exec(read('supabase/migrations/'+file));
    const hit = "select public.a101_count(array['day','month','open','reach1'],'da-1-1')";
    for (const role of ['anon','authenticated']) {
      await db.exec('set role '+role);
      await assert.rejects(db.exec(hit),/permission denied/);
      await assert.rejects(db.exec('select * from a101_usage.counts'),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec("insert into a101_usage.counts values ('2000-01-01','month','',5);set role service_role");
    await db.exec(hit);
    await db.exec(hit);
    await db.exec("select public.a101_count(array['end','done'],'da-1-1')");
    await assert.rejects(db.exec("select public.a101_count(array['open','open'],'da-1-1')"));
    await assert.rejects(db.exec("select public.a101_count(array['day','invalid'],'')"));
    await assert.rejects(db.exec("select public.a101_count(array['done'],'bad')"));
    const rows = (await db.query('select metric, lesson, total::int as n from a101_usage.counts order by metric')).rows;
    assert.deepEqual(rows.map(r=>[r.metric,r.lesson,r.n]),[
      ['day','',2],['done','da-1-1',1],['end','da-1-1',1],['month','',2],['open','da-1-1',2],['reach1','',2]
    ]);
    // Apply the release over a database containing real-shaped historical counters.
    const record = lesson => db.query("select public.a101_count(array['open','end','done'],$1::text)",[lesson]);
    await assert.rejects(record('team-1-1'), /check constraint/);
    await db.exec('reset role');
    const upgrade = readdirSync(path.join(root,'supabase/migrations')).find(f => f.endsWith('_course_stats_team.sql'));
    await db.exec(read('supabase/migrations/'+upgrade));
    for (const role of ['anon','authenticated']) {
      await db.exec('set role '+role);
      await assert.rejects(record('team-1-1'),/permission denied/);
      await assert.rejects(db.exec('select * from a101_usage.counts'),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    for (const id of team) await record(id);
    for (const id of outsideTeam) await assert.rejects(record(id), /check constraint/);
    const [monthly, daily, lessons] = await db.exec(read('tools/stats_report.sql'));
    assert.equal(Number(monthly.rows[0]['Открыли урок']),2);
    assert.equal(Number(daily.rows[0]['Браузеры']),2);
    assert.equal(Number(lessons.rows[0]['С отметкой, %']),50);
    assert.deepEqual(lessons.rows.map(r=>r['Код']),['da-1-1',...team]);
    for (const row of lessons.rows.slice(1)) {
      assert.deepEqual(['Открыли','Увидели конец','Отметили'].map(k=>Number(row[k])),[1,1,1]);
    }
    console.log('Postgres · закрытый доступ, накопление, полное отклонение неверной записи, срок хранения и отчёты OK');
  } finally {await db.close()}
}
async function edge() {
  const origin='https://cosmiksoul.github.io';
  let handler, ok=true;
  const calls=[];
  const env = {
    SUPABASE_PUBLISHABLE_KEYS:'{"default":"public-test"}',
    SUPABASE_SECRET_KEYS:'{"default":"private-test"}', SUPABASE_URL:'https://test.invalid'
  };
  const ctx=vm.createContext({
    Deno:{env:{get:k=>env[k]},serve:f=>{handler=f}}, AbortSignal, TextDecoder, Response,
    fetch: async (url,args)=>{
      assert.equal(url,'https://test.invalid/rest/v1/rpc/a101_count');
      assert.equal(args.headers.apikey,'private-test');
      assert.ok(!args.headers.cookie && !args.headers.origin);
      calls.push(JSON.parse(args.body));
      return new Response(null,{status:ok?204:500});
    }
  });
  vm.runInContext(stripTypeScriptTypes(read('supabase/functions/course-stats/index.ts')),ctx);
  const lessons=Array.from(vm.runInContext('lessons',ctx));
  assert.deepEqual(lessons.sort(),[...actual].sort());
  assert.equal(team.length,18);
  const request = async (data,opts={}) => {
    const method=opts.method||'POST';
    return await handler(new Request('https://test.invalid/',{method,headers:{
      origin,apikey:'public-test','content-type':'application/json',...opts.headers
    },body:method==='POST'?JSON.stringify(data):undefined}));
  };
  const good={lesson:'da-1-1',metrics:['day','month','open','reach1']};
  assert.equal((await request(good,{method:'OPTIONS'})).status,204);
  assert.equal((await request(good,{method:'GET'})).status,405);
  assert.equal((await request(good,{headers:{origin:'https://other.invalid'}})).status,403);
  assert.equal((await request(good,{headers:{apikey:'unknown'}})).status,401);
  for (const bad of [null,{},[],{...good,login:'alice'},{...good,account_id:4},{...good,lesson:'da-1-5'},
    {...good,lesson:'ai-17-1'},{...good,lesson:'da-1-1?path=analyst'}, {metrics:['done']},
    ...outsideTeam.map(lesson=>({...good,lesson})),
    {metrics:['signup'],lesson:''},{metrics:['signup'],login:'alice'},{metrics:['signup','day']},
    {...good,metrics:[...good.metrics,'signup']},{metrics:['start']},{metrics:['start','reach1']},
    {metrics:['open','reach1','start']},{...good,metrics:['open','start']},
    {...good,metrics:['open','reach3','start']},{...good,metrics:['end','reach1','start']},
    {...good,metrics:[...good.metrics,'start','end','done']},
    {metrics:['day','day']},{metrics:['month']},{metrics:['open','reach3','reach5'],lesson:'bi-2-2'},
    {metrics:['day'],lesson:'da-1-1'},{metrics:['sql']},{metrics:['day'],junk:'x'.repeat(512)}])
    assert.equal((await request(bad)).status,400);
  assert.equal(calls.length,0);
  assert.equal((await request(good)).status,204);
  assert.deepEqual(calls[0],{metrics:good.metrics,lesson_id:'da-1-1'});
  assert.equal((await request({metrics:['day']})).status,204);
  assert.deepEqual(calls[1],{metrics:['day'],lesson_id:''});
  assert.equal((await request({metrics:['signup']})).status,204);
  assert.deepEqual(calls.at(-1),{metrics:['signup'],lesson_id:''});
  for (const metrics of [['open','reach1','start'],[...good.metrics,'start'],[...good.metrics,'start','end']]) {
    assert.equal((await request({...good,metrics})).status,204);
    assert.deepEqual(calls.at(-1),{metrics,lesson_id:good.lesson});
  }
  for (const lesson of team) {
    const metrics = ['open','end','done'];
    assert.equal((await request({metrics, lesson})).status,204);
    assert.deepEqual(calls.at(-1),{metrics,lesson_id:lesson});
  }
  ok=false;
  assert.equal((await request({metrics:['day']})).status,503);
  console.log(lessons.length,'уроков · проверка запросов и прав записи OK');
}
(async()=>{
  await edge();
  if (process.argv.includes('--postgres')) await database();
})().catch(err=>{console.error(err);process.exitCode=1;});
