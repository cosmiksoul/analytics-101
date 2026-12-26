// Opt-in check against the deployed endpoints. Only one disposable account, revoked in finally.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs');
const {chromium}=require('playwright');
const origin='https://cosmiksoul.github.io';
const site='https://analytics-101-awards.butteryhoneysuckle7.chatgpt.site';
const api='https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/collection-card';
const sync=api.replace('collection-card','course-sync');
const username='qa_'+randomUUID().replaceAll('-','').slice(0,14), password=randomUUID();
assert(process.argv.includes('--live'),'Requires --live');
let token;
async function post(op,fields={}){
  const res=await fetch(sync,{method:'POST',headers:{origin,'content-type':'application/json',
    ...(token?{'x-course-session':token}:{})},body:JSON.stringify({op,awards:1,...fields}),signal:AbortSignal.timeout(25000)});
  assert.equal(res.status,200,op+' '+res.status);
  return res.json();
}
async function get(url,expected=200,method='GET'){
  const r=await fetch(url,{headers:{'user-agent':'TelegramBot (like TwitterBot)'},redirect:'manual',signal:AbortSignal.timeout(21000),method});
  assert.equal(r.status,expected,method+' '+new URL(url).hostname+' '+new URL(url).pathname.split('/').pop().replace(/[0-9a-f-]{36}/g,'profile')+' '+r.status);
  return r;
}
async function run(){
 const browser=await chromium.launch();
 try {
  token=(await post('signup',{login:username,password})).token;
  let version=(await post('write',{data:{'badge/survey':1,'badge/consent':1,'badge/module-team':1,'badge/first':1,'badge/term':1},version:0})).version;
  const {key}=await post('publish-profile',{nickname:'Сова 101',avatar:'owl',participation:false});
  const base=api+'/'+key;
  const summary=async()=>await (await get(base+'/summary.json')).json();
  const first=await summary();
  assert.deepEqual(Object.keys(first).sort(),['avatar','count','nickname','total','version']);
  assert.equal(first.count,3);assert.equal(first.total,110);
  assert.equal(first.nickname,'Сова 101');assert.equal(first.avatar,'owl');
  console.log('Public-only count and nickname OK');
  const link=site+'/c/'+key+'?v='+first.version;
  const head=await get(link,200,'HEAD');
  assert.match(head.headers.get('content-type'),/text\/html/);
  const html=await (await get(link)).text();
  const meta=k=>html.match(new RegExp('<meta property="og:'+k+'" content="([^"]*)"'))?.[1];
  assert.ok(meta('title')?.includes('Сова 101'));
  assert.ok(meta('description')?.includes('3 из 110'));
  assert.ok(meta('url')===link);
  assert.ok(!html.includes(username)&&!html.includes(token)&&!html.includes('badge/')&&!html.includes('survey'));
  const image=meta('image');
  assert.ok(image===base+'/card.png?v='+first.version);
  console.log('Public HTML, OG tags and HEAD OK');
  async function picture(url,name){
    const res=await get(url);
    assert.equal(res.headers.get('content-type'),'image/png');
    const data=Buffer.from(await res.arrayBuffer());
    assert.equal(data.readUInt32BE(16),1200);assert.equal(data.readUInt32BE(20),630);
    assert.ok(data.length>30000);
    if(process.env.A101_SHOTS)fs.writeFileSync(process.env.A101_SHOTS+'/'+name+'.png',data);
    return data;
  }
  const cover=await picture(image,'collection-live');
  console.log('TelegramBot received a 1200x630 PNG');
  const page=await browser.newPage();
  const target=origin+'/analytics-101/profile.html#'+key;
  await page.route('**/*',r=>r.request().url().startsWith(site+'/')?r.continue():r.fulfill({contentType:'text/html',body:'ok'}));
  await page.goto(link,{waitUntil:'commit'});
  await page.waitForURL(target,{timeout:10000});
  console.log('Visitor arrived at the correct profile');
  const current=(await post('read')).data;
  await post('write',{version,data:{...current,'badge/chapter-team-06':1}});
  const newer=await summary();
  assert.equal(newer.count,4);
  assert.notEqual(newer.version,first.version);
  await post('update-profile',{key,nickname:'Лиса',avatar:'fox'});
  const renamed=await summary();
  assert.notEqual(renamed.version,newer.version);
  const second=await picture(base+'/card.png?v='+renamed.version,'collection-live-edit');
  assert.ok(!second.equals(cover));
  await post('update-profile',{key,nickname:null,avatar:null});
  const blank=await summary();assert.equal(blank.nickname,'');assert.equal(blank.avatar,'');
  await picture(base+'/card.png?v='+blank.version,'collection-live-anonymous');
  await post('hide-profile');
  await get(base+'/summary.json',404);
  await get(image,404);
  await get(link,404);
  console.log('New badge, updated avatar, anonymity and full revocation OK');
 } finally{
   try{if(token)await post('delete',{password});}
   finally{await browser.close();}
 }
}
run().catch(e=>{console.error(e.message.replaceAll(username,'[test]').replaceAll(password,'[hidden]').replace(/[0-9a-f-]{36,}/g,'[hidden]').slice(0,220),
  e.stack?.split('\n').filter(l=>l.includes('test_collection_share')).slice(-2));process.exitCode=1;});
