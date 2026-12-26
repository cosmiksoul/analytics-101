// Node 24, без сети. С --postgres проверяем также миграции в PGlite.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {stripTypeScriptTypes} = require('node:module');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

const free = {goal:'first', obstacle:'new', experience:'', useful:['video'], idea:'',
  priority:null, payment:'free', monthly_usd:null, last_free:'active', last_paid:'never', motivator:'goal'};
const noCourses = {...free, last_free:'never', motivator:'not_applicable'};
const noInterest = {...noCourses, useful:[], payment:'no_interest'};
const month = {...free, last_free:'stopped', last_paid:'finished', motivator:'money',
  priority:'video', payment:'month', monthly_usd:10};
const valid = [free, noCourses, noInterest, month, {...free,last_free:'skip',motivator:'none'},
  {...free,last_paid:'skip',payment:'unsure'}, {...month, payment:'once',monthly_usd:null},
  {...month,payment:'unknown_price',monthly_usd:null}];
const invalid = [{...noCourses,motivator:'money'}, {...noCourses,motivator:'goal'},
  {...free,motivator:'money'}, {...free,motivator:'not_applicable'}, {...noInterest,payment:'free'},
  {...noInterest,monthly_usd:8}, {...free,payment:'no_interest'}, {...month,monthly_usd:null},
  {...noInterest,priority:'video'}, {...month,priority:null}];

async function server() {
  let handler;
  const rows = [];
  const ctx = vm.createContext({
    Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://test.invalid':'local-only'},serve:f=>{handler=f}},
    Response, AbortSignal, TextEncoder, crypto, btoa, atob,
    fetch:async (url, opts)=>{
      if (url==='https://test.invalid/rest/v1/rpc/a101_service') return Response.json(true);
      assert.equal(url,'https://test.invalid/rest/v1/a101_survey');
      rows.push(JSON.parse(opts.body));
      return new Response(null,{status:201});
    }
  });
  vm.runInContext(stripTypeScriptTypes(read('supabase/functions/course-survey/index.ts')),ctx);
  const post = data => handler(new Request('https://test.invalid/',{method:'POST',
    headers:{origin:'https://cosmiksoul.github.io','content-type':'application/json'},body:JSON.stringify(data)}));
  for (const answers of [...valid, ...invalid]) {
    const id = crypto.randomUUID();
    const ticket = await (await post({id})).json();
    const res = await post({id,...ticket,answers});
    assert.equal(res.status,valid.includes(answers)?201:400, JSON.stringify(answers));
  }
  assert.deepEqual(rows.map(({id,...answers})=>answers),valid);
  console.log('Анкета · серверная проверка',valid.length,'допустимых и',invalid.length,'противоречивых сочетаний OK');
}
async function database() {
  const {PGlite} = require('@electric-sql/pglite');
  const db = new PGlite();
  const columns = Object.keys(free);
  const insert = a => db.query('insert into public.a101_survey (id,'+columns.join(',')+
    ') values (gen_random_uuid(),'+columns.map((_,i)=>'$'+(i+1)).join(',')+')',columns.map(k=>a[k]));
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await db.exec(read('supabase/migrations/20261226111143_course_survey.sql'));
    // Старая анкета с противоречием должна сохраниться и попасть в отдельную строку отчёта.
    await insert({...noInterest,payment:'free',motivator:'money'});
    await db.exec(read('supabase/migrations/20261226140548_survey_consistency.sql'));
    for (const role of ['anon','authenticated']) {
      await db.exec('set role '+role);
      await assert.rejects(insert(free), /permission denied/);
      await assert.rejects(db.exec('select * from public.a101_survey'), /permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    for (const answers of valid) await insert(answers);
    for (const answers of invalid) await assert.rejects(insert(answers), /check constraint/);
    const [totals, functions, , motives, pairs] = await db.exec(read('tools/survey_report.sql'));
    const count = key => Number(totals.rows[0][key]);
    assert.equal(count('Анкет'),valid.length+1);
    assert.equal(count('Не нужны предложенные функции'),2);
    assert.equal(count('Только бесплатно'),3);
    assert.equal(count('От $5'),1);
    assert.equal(count('От $10'),1);
    assert.equal(Number(functions.rows.find(r=>r['Функция']==='Видеоуроки')['Назвали цену в месяц']),1);
    const reasons = Object.fromEntries(motives.rows.map(r=>[r['Причина'],Number(r['Анкет'])]));
    assert.equal(reasons['Старые анкеты с неоднозначным ответом'],1);
    assert.equal(reasons['Не было курсов'],2);
    assert.equal(reasons['Потраченные деньги'],3);
    assert.equal(Number(pairs.rows[0]['Сопоставимых пар']),3);
    console.log('Анкета · миграция, старые записи, доступ и отчёты PostgreSQL OK');
  } finally { await db.close(); }
}
(async()=>{
  await server();
  if (process.argv.includes('--postgres')) await database();
})().catch(err=>{console.error(err);process.exitCode=1;});
