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
  // Deleting the mock exposes the native share sheet on Windows Chrome.
  const disableShare=()=>page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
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
  await page.goto(base+'index.html?path=analyst&private=do-not-share#program');
  const home=el('.share-home');
  const image=await el('meta[property="og:image"]').getAttribute('content');
  const version=image.match(/\/share-preview-([0-9a-f]{12})\.png$/)?.[1];
  assert.ok(version);
  const homeURL=canonical+'?v='+version;
  assert.equal(await el('link[rel="canonical"]').getAttribute('href'),canonical);
  assert.equal(await el('meta[property="og:url"]').getAttribute('content'),canonical);
  await fit();
  if(width<721){
    await home.click();
    const shared=await page.evaluate(()=>window.shared.at(-1));
    assert.equal(shared.url,homeURL);
    assert.equal(shared.title,await el('meta[property="og:title"]').getAttribute('content'));
    await page.evaluate(()=>{window.mode='blocked';});
  }
  await home.click();
  await checkDialog(homeURL);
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
    await disableShare();
  }
  await badge.click();
  await checkDialog(canonical+publicBadge);
  assert.ok(await badge.evaluate(n=>document.activeElement===n));
  assert.equal(await el('#pinDialog[open]').count(),1);
  await page.keyboard.press('Escape');
  const profileURL=canonical+'profile.html#fake_example-link_0123456789012345';
  await page.evaluate(url=>{
    const button=document.createElement('button');
    button.id='testProfileShare';
    button.textContent='Поделиться коллекцией';
    button.dataset.shareProfile=url;
    document.body.append(button);
    Object.defineProperty(navigator,'share',{configurable:true,value:async payload=>window.shared.push(payload)});
  },profileURL);
  const profile=el('#testProfileShare');
  if(width<721){
    await profile.click();
    const shared=await page.evaluate(()=>window.shared.at(-1));
    assert.equal(shared.url,profileURL);
    assert.equal(shared.title,'Коллекция наград · Аналитика 101');
    await disableShare();
  }
  await profile.click();
  await checkDialog(profileURL);
  await profile.evaluate(b=>b.dataset.shareProfile='https://invalid.example/profile.html#must-not-be-shared');
  await profile.click();
  assert.equal(await el('#shareDialog').count(),0);
  for(const id of ['first','signup']){
    const filename='badge-'+id+'.html';
    await page.goto(base+filename);
    await disableShare();
    await el('button[data-share-badge="'+id+'"]').click();
    await checkDialog(canonical+filename);
  }
  assert.deepEqual(errors,[]);
  await page.context().close();
  console.log(width,'px · ссылки на курс, коллекцию, уроки и награды, отмена, соцсети, буфер обмена и фокус OK');
}
(async()=>{
  const browser=await chromium.launch();
  try{for(const width of [320,1366])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
