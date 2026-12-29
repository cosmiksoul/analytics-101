// Два чистых браузерных профиля и локальный обработчик. Не обращаемся к боту или серверу.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash, createDecipheriv} = require('node:crypto');
const {chromium} = require('playwright');
const site = path.resolve(process.env.A101_SITE || path.join(__dirname, '../site'));
const origin = 'http://127.0.0.1:8517';
const home = origin + '/index.html';
const id = 'cabae9f5-53ac-4fb7-878c-b14dd77c10c2';
const receiveId = 'a59973a9-ebdf-4278-9bb6-930cd97577bc';
const url = 'https://t.me/analytics_101_bot?start=transfer_' + id;
const lesson = 'da-3-2';
const noteText = 'Только в учебном профиле';

async function check(browser, width) {
  const errors = [], calls = [];
  let ticket, damage = false, ttl = 600000;
  const headers = {'access-control-allow-origin': origin, 'access-control-allow-methods':'POST',
    'access-control-allow-headers':'content-type'};
  async function intercept(route) {
    const req = route.request(), target = new URL(req.url());
    if (req.method() === 'GET' && target.origin === origin) {
      const file = path.resolve(site, decodeURIComponent(target.pathname.slice(1)));
      if (file.startsWith(site + path.sep) && fs.statSync(file,{throwIfNoEntry:false})?.isFile())
        return route.fulfill({path:file});
      return route.abort();
    }
    if (!target.pathname.endsWith('/student-access') || target.search) {
      errors.push('Unexpected URL ' + target.pathname);
      return route.abort();
    }
    if (req.method() === 'OPTIONS') return route.fulfill({status:204,headers});
    const h = await req.allHeaders();
    if (h.referer || h.cookie || h.authorization || h['x-course-session']) errors.push('Credentials or referrer');
    const body = req.postDataJSON();
    calls.push(body);
    const reply = json => route.fulfill({json:{ok:true,...json},headers});
    if (body.action === 'transfer-create') {
      ticket = body;
      return reply({id,url,expires:new Date(Date.now()+ttl).toISOString()});
    }
    if (ticket && ticket.proof === body.proof) {
      if (body.action === 'transfer-cancel' && body.id === id) {
        ticket = null;
        return reply({});
      }
      if (body.action === 'transfer-take' && body.id === receiveId) {
        const {payload} = ticket;
        ticket = null;
        return reply({payload:damage ? (payload[0] === 'x' ? 'y' : 'x') + payload.slice(1) : payload});
      }
    }
    return route.fulfill({status:400,headers,json:{ok:false,error:'invalid'}});
  }
  async function profile() {
    const page = await browser.newPage({viewport:{width,height:680}, reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*',intercept);
    await page.goto(home);
    return page;
  }
  const source = await profile(), dest = await profile();
  const fit = async (page,stage) => {
    assert.ok(await page.locator('#progress').evaluate(node =>
      node.open && node.scrollWidth <= node.clientWidth+1 && node.getBoundingClientRect().width <= innerWidth+1));
    if (process.env.A101_TRANSFER_SHOTS) await page.screenshot({
      path:path.join(process.env.A101_TRANSFER_SHOTS, 'transfer-'+stage+'-'+width+'.png')
    });
  };
  const storage = (page,key) => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
  const entry = source.locator('#tgTransferEntry');
  const create = source.locator('#tgCreate');
  const input = dest.locator('#tgReceiveCode');
  const receive = async () => {
    await dest.goto(home + '#receive=' + receiveId);
    await input.waitFor();
    assert.equal(dest.url(), home);
  };
  const send = async () => {
    assert.ok(await create.isDisabled());
    await source.locator('#tgConsent').check();
    await create.click();
    await source.locator('#tgOpenBot').waitFor();
    assert.equal(await source.locator('#tgOpenBot').getAttribute('href'),url);
    return (await source.locator('#tgTransferCode').textContent()).replace(/\s/g,'');
  };
  const submit = async code => {
    await input.fill(code);
    await dest.locator('#tgTake').click();
  };
  try {
    const key = await source.evaluate(({lesson,noteText}) => {
      const save = (k,v) => localStorage.setItem(k,JSON.stringify(v));
      const section = Object.keys(A101.catalog[lesson].sections)[0];
      save(A101.storageKey,[lesson]);
      save('a101-notes',[{key:'note-1234',id:lesson,at:1000,section,quote:'Объединение',text:noteText,other:'private'}]);
      save('a101-recent',[{id:lesson,at:1000,other:'private'}]);
      save('a101-last',{id:lesson,section});
      save(lesson+'-answers',{q1:1,q2:0});
      save('a101-repeats',{[lesson+':q2']:{step:1,due:21000,other:'private'}});
      save('a101-device-other',{token:'private'});
      save('a101-guest-v1',{token:'private'});
      return A101.storageKey;
    },{lesson,noteText});
    await dest.evaluate(lesson => localStorage.setItem(lesson+'-answers',JSON.stringify({q1:2})),lesson);
    if (width === 320) await source.locator('course-nav #theme').click();
    await source.goto(home+'#transfer');
    await create.waitFor();
    await fit(source,'prepare');
    assert.equal(calls.length,0);
    await source.locator('#tgBack').click();
    await source.locator('#downloadProgress').waitFor();
    await entry.click();
    const code = await send();
    await fit(source,'ready');
    assert.match(code,/^[\dA-F]{32}$/);
    assert.equal(calls.length,1);
    assert.deepEqual(Object.keys(ticket).sort(),['action','payload','proof']);
    const raw = Buffer.from(code,'hex');
    assert.equal(ticket.proof,createHash('sha256').update(raw).digest('hex'));
    assert.ok(!JSON.stringify(ticket).includes(code) && !JSON.stringify(ticket).includes(noteText));
    const bytes = Buffer.from(ticket.payload,'base64');
    const decipher = createDecipheriv('aes-128-gcm',raw,bytes.subarray(0,12));
    decipher.setAuthTag(bytes.subarray(-16));
    const plain = Buffer.concat([decipher.update(bytes.subarray(12,-16)),decipher.final()]).toString();
    assert.ok(!plain.includes('private'));
    assert.deepEqual(JSON.parse(plain).completed,[lesson]);
    assert.equal(JSON.parse(plain).personal.notes[0].text,noteText);
    assert.ok(await source.evaluate(code => !JSON.stringify(localStorage).replace(/\s/g,'').includes(code),code));
    await receive();
    await fit(dest,'receive');
    await submit('ffaa');
    await dest.locator('#tgTransferStatus.error').waitFor();
    assert.equal(calls.length,1);
    await submit((code[0] === '0' ? '1':'0') + code.slice(1));
    await dest.locator('#tgTransferStatus.error').filter({hasText:/Проверьте/}).waitFor();
    assert.ok(ticket);
    await submit(code.toLowerCase().match(/.{4}/g).join(' '));
    await dest.locator('#importPreview').waitFor();
    assert.equal(ticket,null);
    assert.equal(await storage(dest,key),null);
    assert.equal(await storage(dest,'a101-notes'),null);
    assert.ok(await dest.locator('#tgImportNotice').isVisible());
    await fit(dest,'confirm');
    await dest.locator('#mergeProgress').click();
    assert.deepEqual(await storage(dest,key),[lesson]);
    assert.deepEqual(await storage(dest,lesson+'-answers'),{q1:2,q2:0});
    assert.equal((await storage(dest,'a101-notes'))[0].text,noteText);
    assert.equal((await storage(dest,'a101-recent'))[0].id,lesson);
    assert.equal((await storage(dest,'a101-last')).id,lesson);
    assert.equal((await storage(dest,'a101-repeats'))[lesson+':q2'].step,1);
    await dest.locator('#closeProgress').click();
    await receive();
    await submit(code);
    await dest.locator('#tgTransferStatus.error').waitFor();
    assert.ok(await dest.locator('#importPreview').isHidden());
    await source.locator('#closeProgress').click();
    await source.goto(home+'#progress');
    await entry.click();
    const second = await send();
    assert.notEqual(second,code);
    damage = true;
    await submit(second);
    await dest.locator('#tgTransferStatus.error').filter({hasText:/проверить копию/}).waitFor();
    assert.ok(await dest.locator('#importPreview').isHidden());
    await source.keyboard.press('Escape');
    await source.goto(home+'#transfer');
    await send();
    await source.locator('#tgRevoke').click();
    await source.locator('#tgTransferStatus').filter({hasText:/Копия удалена/}).waitFor();
    assert.equal(ticket,null);
    assert.equal(calls.at(-1).id,id);
    assert.equal(await source.locator('#tgTransferCode').textContent(),'');
    assert.deepEqual(await storage(source,key),[lesson]);
    ttl = 800;
    await send();
    await source.locator('#tgTransferStatus').filter({hasText:/Время истекло/}).waitFor();
    assert.equal(await source.locator('#tgTransferCode').textContent(),'');
    assert.ok(await create.isDisabled());
    ticket = null;
    await source.locator('#tgBack').click();
    await source.evaluate(() => {
      const note = JSON.parse(localStorage.getItem('a101-notes'))[0];
      const notes = Array.from({length:800},(_,i)=>({...note,key:'large-'+(1000+i),text:'a'.repeat(2000)}));
      localStorage.setItem('a101-notes',JSON.stringify(notes));
    });
    await entry.click();
    await source.locator('#tgConsent').check();
    await create.click();
    await source.locator('#tgTransferStatus.error').filter({hasText:/слишком большая/}).waitFor();
    assert.equal(ticket,null);
    assert.deepEqual(errors,[]);
    console.log(width,'px · Telegram transfer, consent, encryption, preview, merge, replay, integrity, cancellation, size OK');
  } finally {await source.close(); await dest.close();}
}

module.exports = async browser => {for (const width of [320,1366]) await check(browser,width);};
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  try {await module.exports(browser);} finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode=1;});
