// Run after tools/build_site.py. All pages come from disk, including the public badge.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const site=path.resolve(__dirname,'../site');
const base='http://127.0.0.1:8517/';
const canonical='https://cosmiksoul.github.io/analytics-101/';

async function run(browser,width){
  const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const req=r.request(),url=new URL(req.url());
    const filename=path.resolve(site,url.pathname.slice(1));
    if(req.url().startsWith(base) && req.method()==='GET' && filename.startsWith(site+path.sep) && fs.existsSync(filename))
      return r.fulfill({path:filename});
    errors.push(req.method()+' '+url.origin+url.pathname);
    return r.abort();
  });
  await page.addInitScript(()=>{
    window.shared=[];
    Object.defineProperty(navigator,'share',{configurable:true,value:async payload=>{
      window.shared.push(payload);
      if(window.mode==='cancel')throw new DOMException('Cancel','AbortError');
      if(window.mode==='blocked')throw new DOMException('Unavailable','NotAllowedError');
    }});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.denied)throw new Error('Clipboard disabled');
      window.copied=text;
    }}});
  });
  const el=sel=>page.locator(sel);
  const fit=async()=>assert.ok(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')]
    .every(node=>node.scrollWidth<=node.clientWidth+1)),page.url());
  const checkDialog=async url=>{
    await el('#shareDialog[open]').waitFor();
    await fit();
    assert.equal(await el('#shareDialog input').inputValue(),url);
    assert.deepEqual(await el('.share-networks a').evaluateAll(nodes=>nodes.map(a=>{
      const u=new URL(a.href);
      return [u.host,u.searchParams.get('url'),a.rel,a.target];
    })),['t.me','vk.com','www.linkedin.com'].map(host=>[host,url,'noopener noreferrer','_blank']));
    await el('.share-copy button').click();
    assert.equal(await page.evaluate(()=>window.copied),url);
    await page.evaluate(()=>{window.denied=true;});
    await el('.share-copy button').click();
    assert.match(await el('.share-status').innerText(),/вручную/);
    await page.evaluate(()=>{window.denied=false;});
    await page.keyboard.press('Escape');
    await el('#shareDialog').waitFor({state:'detached'});
  };
  const lesson='da-1-1-jupyter-kernel.html';
  await page.goto(base+lesson+'?path=analyst&private=do-not-share#idea');
  const top=el('.lesson-overline .share-lesson');
  await top.waitFor();
  await fit();
  assert.ok(await top.evaluate(n=>n.getBoundingClientRect().left>=document.querySelector('.quickMark').getBoundingClientRect().right));
  if(width<721){
    await top.click();
    assert.equal(await page.evaluate(()=>window.shared[0].url),canonical+lesson);
    await page.evaluate(()=>{window.mode='cancel'});
    await top.click();
    assert.equal(await el('#shareDialog').count(),0);
    await page.evaluate(()=>{window.mode='blocked'});
  }
  await top.click();
  await checkDialog(canonical+lesson);
  assert.ok(await top.evaluate(n=>document.activeElement===n));
  await el('.end-actions .share-lesson').click();
  await checkDialog(canonical+lesson);
  await page.evaluate(()=>localStorage.setItem('a101-done','["da-1-1"]'));
  await page.goto(base+'personal.html#badges');
  await el('[data-pin=module-da]').click();
  assert.equal(await el('#pinDialog [data-share-badge]').count(),0);
  await page.keyboard.press('Escape');
  await el('[data-pin=first]').click();
  const badge=el('#pinDialog [data-share-badge="first"]');
  const publicBadge='badge-first.html';
  if(width<721){
    await badge.click();
    const shared=await page.evaluate(()=>window.shared.at(-1));
    assert.equal(shared.url,canonical+publicBadge);
    assert.ok(shared.text.includes('Первый шаг'));
    await page.evaluate(()=>{delete navigator.share;});
  }
  await badge.click();
  await checkDialog(canonical+publicBadge);
  assert.ok(await badge.evaluate(n=>document.activeElement===n));
  assert.equal(await el('#pinDialog[open]').count(),1);
  await page.goto(base+publicBadge);
  await page.evaluate(()=>{delete navigator.share;});
  await el('button[data-share-badge="first"]').click();
  await checkDialog(canonical+publicBadge);
  assert.deepEqual(errors,[]);
  await page.context().close();
  console.log(width,'px · ссылки на уроки и награды, отмена, соцсети, буфер обмена и фокус OK');
}
(async()=>{
  const browser=await chromium.launch();
  try{for(const width of [320,1366])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
