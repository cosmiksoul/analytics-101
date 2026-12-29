// After preparing the private catalog. Node 24 and @electric-sql/pglite, no network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {PGlite} = require('@electric-sql/pglite');
const root = path.join(__dirname,'..');
const read = file => fs.readFileSync(path.resolve(root,file),'utf8');
const page = read(path.join(process.env.A101_SITE || 'site','personal.html'));
const course = JSON.parse(page.match(/window\.A101 = (\{.*?\});<\/script>/)[1]);
const paths = Object.fromEntries(Object.entries(course.paths).map(([key,p])=>[key,p.stages]));
const files = Object.fromEntries(Object.entries(course.lessons).map(([id,p])=>[id,p.file]));

// Compare against the exact sync and navigation code of a freshly signed-in device.
let raw;
const ctx = {window:{A101:course},localStorage:{getItem:key=>raw[key]??null}};
const helpers = read('supabase/functions/course-sync/awards.js').replaceAll('export function ','function ');
const model = vm.runInNewContext(helpers+'\n'+read('engine/sync/model.js')+'\ncourseModel',ctx);
const {materialize} = model({files,paths,labs:course.labs});
vm.runInNewContext(read('engine/continuation.js'),ctx);
function browser(data) {
  raw=materialize({},data);
  course.route={core:raw['a101-route']==='core'};
  const done=new Set(JSON.parse(raw['a101-done']||'[]'));
  const {next,url}=course.continuation(course.lessons,done);
  return next ? {title:next.title,id:next.id,url:'https://cosmiksoul.github.io/analytics-101/'+url} : null;
}

async function test() {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role; create schema a101_reminders;');
    const dir=path.join(root,'supabase/migrations');
    const sql=read(path.join(dir,fs.readdirSync(dir).find(name=>name.endsWith('_student_reminders.sql'))));
    await db.exec(sql.match(/-- BEGIN reminder catalog[\s\S]+?-- END reminder catalog/)[0]);
    const seed=read('supabase/.temp/reminder_catalog.sql');
    await db.exec(seed);
    await db.exec(seed);
    let checks=0;
    async function check(data) {
      const {rows}=await db.query('select a101_reminders.lesson($1) as lesson',[JSON.stringify(data)]);
      assert.deepEqual(rows[0].lesson,browser(data),JSON.stringify(data).slice(0,160));
      checks++;
    }
    const ids=Object.keys(files);
    const finished=keys=>Object.fromEntries(keys.map(key=>['done/'+key,1]));
    await check({});
    await check({route:'core'});
    await check(finished(ids));
    await check({route:'core',...finished(ids.filter(id=>!course.lessons[id].optional))});
    for(const id of ids) {
      const last=id+'#'+Object.keys(course.lessons[id].sections)[0]+'#';
      await check({last});
      await check({last,route:'core',['done/'+id]:1});
    }
    await check({last:'da-1-1#external?token=secret#',path:'not-a-route'});
    await check({last:'da-11-5#code#product'});
    for(const [key,stages] of Object.entries(paths)) {
      const outside=ids.find(id=>!stages.flat().includes(id));
      for(const [start,stage] of stages.entries()) {
        const active=stages.slice(start).flat(),id=stage.at(-1);
        const p={path:key,['start/'+key]:start};
        await check(p);
        await check({...p,last:id+'#code#'+key});
        await check({...p,last:id+'#idea#'+key,['position/'+key]:stage[0]+'#code'});
        await check({...p,last:outside+'#code#',['position/'+key]:id+'#idea'});
        await check({...p,last:outside+'#code#',['position/'+key]:id+'#idea',['done/'+id]:1});
        await check({...p,last:active.at(-1)+'#code#'+key,...finished(active.slice(1))});
        await check({...p,...finished(active)});
      }
    }
    console.log('Reminders ·',checks,'matches with personal.html:',ids.length,'lessons,',Object.keys(paths).length,'paths');
  } finally { await db.close(); }
}
test().catch(error=>{ console.error(error.message,error.actual,error.expected,error.where); process.exitCode=1; });
