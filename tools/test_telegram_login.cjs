// Hosted account UI against an in-memory bot and account service. Never calls Telegram or Supabase.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const site=path.resolve(process.env.A101_SITE||path.join(__dirname,'../site'));
const origin='http://127.0.0.1:8517', cabinet=origin+'/personal.html';
const token='a'.repeat(64), secret='b'.repeat(64), password='only-a-local-fixture';
const key='a101-cloud-v1', binding=randomUUID();

async function test(browser,width) {
  const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width,height:680}});
  const calls=[],errors=[],cloud={id:randomUUID(),login:'telegram_reader',version:1,positions:1,
    signupBadge:1,mail:true,linked:false,data:{'done/da-12-1':1}};
  let allowLogin=false, verdict='pending', requestId, failPassword=true, release;
  await ctx.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==='GET'&&url.origin===origin){
      const file=path.resolve(site,'.'+decodeURIComponent(url.pathname));
      if(file.startsWith(site+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile())
        return route.fulfill({path:file});
    }
    const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST',
      'access-control-allow-headers':'content-type, x-course-session'};
    const reply=(json,status=200)=>route.fulfill({json,status,headers});
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(req.method()!=='POST'){errors.push(url.pathname);return route.abort();}
    const body=req.postDataJSON(),h=await req.allHeaders(),op=body.action||body.op;
    calls.push(op);
    if(h.cookie||h.authorization||h.referer||url.search||url.hash)errors.push('Unexpected request metadata');
    if(url.pathname.endsWith('/student-access')){
      if(h['x-course-session'])errors.push('Unexpected session');
      if(op==='login-start'){
        assert.deepEqual(body,{action:op});
        requestId=randomUUID();
        return reply({ok:true,requestId,secret,url:'https://t.me/ExampleBot?start=login_'+requestId,
          matchCode:'001234',expires:new Date(Date.now()+300000).toISOString()});
      }
      assert.deepEqual(body,{action:op,requestId,secret});
      if(op==='login-cancel')return reply({ok:true});
      if(op==='login-poll'){
        if(verdict==='late')await new Promise(resolve=>{release=resolve;});
        if(verdict==='approved'||verdict==='late')return reply({ok:true,status:'approved',...cloud,token});
        return reply({ok:true,status:verdict});
      }
    }
    if(h['x-course-session']!==token)errors.push('Missing course session');
    if(url.pathname.endsWith('/course-sync')){
      if(op==='telegram-login'){
        assert.deepEqual(body,{op,binding,enabled:!allowLogin,...(allowLogin?{}:{password})});
        if(failPassword){failPassword=false;return reply({error:'credentials'},403);}
        allowLogin=body.enabled;
        return reply({ok:true});
      }
      if(op==='write'){cloud.data=body.data;cloud.version++;}
      if(['write','read','logout'].includes(op))return reply(cloud);
    }
    if(url.pathname.endsWith('/student-reminders')&&op==='status'){
      assert.deepEqual(body,{action:'status'});
      return reply({linked:true,binding,allowLogin,enabled:false,days:[1],time:'19:00',timezone:'UTC'});
    }
    errors.push('Unknown operation '+op);
    return route.abort();
  });
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5000);
  const el=s=>p.locator(s),action=s=>el('[data-sync="'+s+'"]').click();
  const stored=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
  const fits=async()=>assert.ok(await p.evaluate(()=>{
    const d=document.querySelector('dialog[open]');
    return d&&d.clientWidth+1>=d.scrollWidth&&document.documentElement.scrollWidth<=innerWidth+1;
  }));
  const login=async()=>{
    await action('telegram');
    assert.equal(await el('#syncMatch').textContent(),'001234');
    assert.equal(await el('#syncTelegram').getAttribute('href'),'https://t.me/ExampleBot?start=login_'+requestId);
    const view=await p.evaluate(()=>[document.body.innerHTML,location.href,localStorage,sessionStorage].map(x=>JSON.stringify(x)).join(''));
    assert.ok(!view.includes(secret));
    await fits();
  };
  const response=op=>p.waitForResponse(r=>r.request().method()==='POST' &&
    ['action','op'].some(k=>r.request().postDataJSON()[k]===op));
  const next=async()=>{
    const request=verdict==='late'?p.waitForRequest(r=>r.method()==='POST'&&r.postDataJSON().action==='login-poll'):response('login-poll');
    await p.clock.fastForward(3100);
    await request;
  };
  try{
    await p.clock.install();
    await p.goto(cabinet+'?auth=signin');
    await el('[data-sync=telegram]').waitFor();
    await p.evaluate(()=>localStorage.setItem('a101-marks','["bi-1-1"]'));
    assert.deepEqual(calls,[]);
    await login();
    await Promise.all([response('login-cancel'),p.keyboard.press('Escape')]);
    await el('#syncDialog').waitFor({state:'hidden'});
    await p.clock.fastForward(6000);
    assert.deepEqual(calls,['login-start','login-cancel']);
    await el('#syncEntry').click();
    for(verdict of ['denied','expired']){
      await login();
      await next();
      await el('[data-sync=telegram]').waitFor();
      assert.equal(await stored(key),null);
    }
    // Closing while polling must not expose the late response to a new sign-in attempt.
    verdict='late';
    await login();
    await next();
    await Promise.all([response('login-cancel'),action('signin')]);
    await el('#syncForm [name=login]').waitFor();
    const revoked=response('logout');
    release();
    await revoked;
    assert.equal(await el('.sync-count').count(),0);
    assert.equal(await stored(key),null);
    verdict='approved';
    await login();
    await next();
    await el('.sync-count').first().waitFor();
    await Promise.all([response('logout'),action('close')]);
    await el('#syncDialog').waitFor({state:'hidden'});
    assert.equal(await stored(key),null);
    assert.equal(calls.filter(c=>c==='logout').length,2);
    await el('#syncEntry').click();
    verdict='pending';
    await login();
    await next();
    assert.equal(await stored(key),null);
    verdict='approved';
    await next();
    await el('.sync-count').first().waitFor();
    assert.ok((await el('#syncTitle').textContent()).includes(cloud.login));
    assert.equal(await stored(key),null);
    assert.equal(await stored('a101-done'),null);
    await el('[data-sync=cloud]').waitFor();
    await fits();
    await el('#syncForm [type=submit]').click();
    await el('#syncStatus').filter({hasText:'Синхронизировано'}).waitFor();
    assert.equal((await stored(key)).login,cloud.login);
    assert.equal((await stored(key)).token,token);
    assert.ok(!JSON.stringify(await stored(key)).includes(secret));
    assert.equal(cloud.data['mark/bi-1-1'],1);
    assert.deepEqual(await stored('a101-done'),['da-12-1']);
    await el('#syncEntry').press('Enter');
    await action('chat');
    const pass=el('#reminderLogin [name=password]'), toggle=el('[data-remind=loginSetting]');
    await pass.waitFor();
    await fits();
    await pass.fill(password);
    await toggle.click();
    await el('#reminderError').filter({hasText:'пароль'}).waitFor();
    assert.equal(await pass.inputValue(),'');
    assert.equal(allowLogin,false);
    await pass.fill(password);
    await toggle.click();
    await el('#reminderStatus').filter({hasText:'разрешён'}).waitFor();
    assert.equal(allowLogin,true);
    await el('#reminderClose').click();
    await toggle.waitFor({state:'detached'});
    await el('#reminderEntry').press('Enter');
    await toggle.waitFor();
    assert.equal(await pass.count(),0);
    await toggle.click();
    await el('#reminderStatus').filter({hasText:'отключён'}).waitFor();
    assert.equal(allowLogin,false);
    assert.ok(!calls.includes('signup')&&!calls.includes('save'));
    assert.deepEqual(errors,[]);
    console.log(width,'px · Telegram consent, pending, rejection, expiry, cancelled session, preview and sync OK');
  }finally{await ctx.close();}
}
module.exports=async browser=>{for(const width of [320,1366])await test(browser,width);};
if(require.main===module)(async()=>{
  const browser=await chromium.launch();
  try{await module.exports(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
