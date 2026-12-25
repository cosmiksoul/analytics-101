// Test email screens with a local Auth stub, without accounts, network or real mail.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const from='student@example.invalid',otp='01234567';
async function run(browser,width) {
  const page=await browser.newPage({viewport:{width,height:760}});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());
  for(const name of ['email_change','recovery']){
    const text=src('supabase/templates/'+name+'.html');
    assert.deepEqual(text.match(/{{.*?}}/g),['{{ .Token }}']);
    await page.setContent(text.replace('{{ .Token }}',otp));
    assert.ok(await page.getByText(otp,{exact:true}).isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setContent('<main class="personal"><div class="me-heading"></div><div class="me-foot"></div></main>');
  await page.addStyleTag({content:src('engine/sync/account.css')});
  await page.addScriptTag({content:src('engine/sync/account.js')});
  await page.evaluate(({from,otp})=>{
    const user={login:'tester',mail:true,linked:false};
    window.calls=[];
    const submit=async(op,b={})=>{
      window.calls.push(op);
      if(op==='features')return {mail:true};
      if(b.email!==from)throw Error('mail');
      if(['confirm','reset'].includes(op)&&b.code!==otp)throw Error('code');
      if(op==='confirm')user.linked=true;
    };
    window.signedIn=true;
    courseAccount({request:submit,setting:submit,current:()=>window.signedIn?user:null,cancel:()=>{}});
  },{from,otp});
  const action=k=>page.locator('[data-sync="'+k+'"]').click();
  const field=(k,v)=>page.locator('#syncForm [name="'+k+'"]').fill(v);
  const submit=()=>page.locator('#syncForm [type=submit]').click();
  await page.locator('#syncEntry').click();await action('link');
  await field('email',from);await field('password','test-only-password');await submit();
  await field('code','00000000');await submit();
  assert.ok((await page.locator('#syncError').innerText()).includes('Проверьте код'));
  await field('code',otp);await submit();
  await page.locator('[data-sync=unlink]').waitFor();
  await page.locator('#syncClose').click();
  await page.evaluate(()=>{window.signedIn=false;});
  await page.locator('#syncEntry').click();await action('forgot');await action('recover');
  await field('email',from);await submit();
  await field('code',otp);await field('next','new-test-password');await field('repeat','new-test-password');await submit();
  await page.getByText(/Пароль изменён/).waitFor();
  assert.deepEqual(await page.evaluate(()=>window.calls),['link','confirm','confirm','features','recover','reset']);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'px: templates, link, incorrect OTP, confirmation and reset screens OK (offline)');
}
(async()=>{
  const browser=await chromium.launch();
  try{for(const width of [320,1280])await run(browser,width);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
