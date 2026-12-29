// Node 24. No network, real sessions or Telegram accounts.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const {createHash,webcrypto} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');
const source = readFileSync(path.join(__dirname,'../supabase/functions/student-access/index.ts'),'utf8');
const origin = 'https://cosmiksoul.github.io';
const requestId = 'dfb49d25-ec31-40f8-8121-70bfca331ba1', id = '57e76f86-8bc3-4b20-8c26-e59f88951f04';
const hash = x => createHash('sha256').update(x).digest('hex');
const proof = hash('test'), payload = Buffer.alloc(40,255).toString('base64');
const start = {action:'login-start'}, create = {action:'transfer-create',proof,payload};
const ip = '192.0.2.101';
const max = 2*1024*1024;

function server(keys) {
  const env = {SUPABASE_URL:'https://test.invalid',...keys};
  const calls = [], rpc = {result:{ok:true}};
  let handler;
  vm.runInNewContext(stripTypeScriptTypes(source),{
    Deno:{env:{get:k=>env[k]},serve:f=>{handler=f}},
    crypto:webcrypto,AbortSignal,Headers,Request,Response,TextEncoder,TextDecoder,
    fetch:async (url,init)=>{
      calls.push(new Request(url,init));
      if(rpc.result==='offline')throw Error('private details');
      if(typeof rpc.result==='number')return new Response('private details',{status:rpc.result});
      return Response.json(rpc.result);
    }
  });
  async function request(data,opts={}) {
    const {method='POST',raw,headers={}}=opts;
    const h=new Headers({'content-type':'application/json; charset=utf-8',cookie:'private',
      'cf-connecting-ip':ip,'x-forwarded-for':'198.51.100.99',origin,...headers});
    if(opts.noOrigin)h.delete('origin');
    const response=await handler(new Request('https://test.invalid/functions/v1/student-access',{
      method,headers:h,body:method==='POST'?raw??JSON.stringify(data):undefined
    }));
    assert.equal(response.headers.get('cache-control'),'no-store');
    return response;
  }
  async function expect(data,status,error,options) {
    const res=await request(data,options);
    assert.equal(res.status,status);
    assert.deepEqual(await res.json(),{ok:false,error});
  }
  async function verify(op,args,legacy=false) {
    assert.equal(calls.length,1);
    const call=calls.shift();
    assert.equal(call.url,'https://test.invalid/rest/v1/rpc/a101_student_access');
    assert.equal(call.method,'POST');
    for(const h of ['cookie','origin','x-course-session','cf-connecting-ip','x-forwarded-for'])
      assert.ok(!call.headers.has(h),h);
    const key=legacy?'legacy-test':'service-test';
    assert.equal(call.headers.get('apikey'),key);
    assert.equal(call.headers.get('authorization'),legacy?'Bearer legacy-test':null);
    const data=await call.json();
    assert.deepEqual(data,{op,args:{...args,bucket:hash(key+':student-access:'+ip)}});
    return data.args;
  }
  return {calls,rpc,request,expect,verify};
}

async function test() {
  const {calls,rpc,request,expect,verify}=server({SUPABASE_SECRET_KEYS:'{"default":"service-test"}',
    SUPABASE_SERVICE_ROLE_KEY:'legacy-test',A101_SMTP_READY:'true'});
  for(const host of [origin,'http://127.0.0.1:8517']){
    const res=await request(start,{method:'OPTIONS',headers:{origin:host}});
    assert.equal(res.status,204);
    assert.equal(res.headers.get('access-control-allow-origin'),host);
    assert.equal(res.headers.get('access-control-allow-headers'),'content-type');
  }
  await expect(start,403,'invalid',{noOrigin:true});
  for(const host of ['https://wrong.invalid','http://127.0.0.1:9999','null']){
    const res=await request(start,{headers:{origin:host}});
    assert.equal(res.status,403);
    assert.ok(!res.headers.has('access-control-allow-origin'));
  }
  await expect(start,405,'invalid',{method:'GET'});
  await expect(start,415,'invalid',{headers:{'content-type':'text/plain'}});
  await expect(start,400,'invalid',{raw:'{'});
  await expect(start,413,'too_large',{headers:{'content-length':String(max+2000)}});
  await expect({action:'transfer-create',proof,payload:'я'.repeat(max/2+1024)},413,'too_large',
    {headers:{'content-length':'1'}});
  await expect({...create,payload:'a'.repeat(max+4)},413,'too_large');
  for(const body of [null,[],{}, {action:'invalid'}, {...start,owner:'other'},
    {action:'reset-login',id},{action:'login-setting',binding:id,enabled:true},{op:'reset-login',args:{id}},
    {action:'login-poll',requestId,secret:proof.slice(1)}, {action:'login-poll',requestId,secret:[proof]},
    {action:'login-cancel',requestId:'bad',secret:proof},{action:'login-poll',secret:proof,requestId,sessionDigest:proof},
    {...create,proof:proof.toUpperCase()},{...create,proof:123},{...create,chat_id:1},
    ...[true,'short','a'.repeat(41),'a'.repeat(39)+'!','a'.repeat(37)+'==='].map(payload=>({...create,payload})),
    {action:'transfer-take',id:'abc',proof},{action:'transfer-cancel',proof,id,key:'private'}])
    await expect(body,400,'invalid');
  assert.equal(calls.length,0);

  const expires='2026-12-29T17:00:00Z';
  rpc.result={ok:true,url:'https://t.me/analytics_101_bot?start=login_'+requestId,requestId,matchCode:'012345',expires};
  const login=await (await request(start)).json();
  const {secret,...data}=login;
  assert.deepEqual(data,rpc.result);
  assert.match(secret,/^[0-9a-f]{64}$/);
  const digest=hash(secret);
  await verify(start.action,{digest});
  const poll={action:'login-poll',requestId,secret};
  const account={id,login:'example',linked:false,version:0,data:{'badge/signup':1}};
  const previous=new Set([secret,digest]);
  for(const status of ['pending','denied','expired','approved']){
    rpc.result={ok:true,status,...account,private:'must not leak'};
    const result=await (await request(poll)).json();
    const {sessionDigest}=(await calls[0].clone().json()).args;
    assert.match(sessionDigest,/^[0-9a-f]{64}$/);
    assert.ok(!previous.has(sessionDigest));
    previous.add(sessionDigest);
    await verify(poll.action,{requestId,digest,sessionDigest});
    if(status!=='approved')assert.deepEqual(result,{ok:true,status});
    else {
      const {token,...state}=result;
      assert.match(token,/^[0-9a-f]{64}$/);
      assert.equal(hash(token),sessionDigest);
      assert.deepEqual(state,{ok:true,status,...account,positions:1,signupBadge:1,mail:true});
    }
  }
  rpc.result={ok:true,...account};
  assert.deepEqual(await (await request({...poll,action:'login-cancel'})).json(),{ok:true});
  await verify('login-cancel',{requestId,digest});

  rpc.result={ok:true,url:'https://t.me/analytics_101_bot?start=transfer_'+id,id,expires};
  for(const body of [create,{...create,payload:'A'.repeat(max)}]){
    assert.deepEqual(await (await request(body)).json(),rpc.result);
    await verify(create.action,{payload:body.payload,proof});
  }
  rpc.result={ok:true,payload,private:'must not leak'};
  for(const action of ['transfer-take','transfer-cancel']){
    const res=await request({action,id,proof});
    assert.deepEqual(await res.json(),action==='transfer-take'?{ok:true,payload}:{ok:true});
    await verify(action,{id,proof});
  }
  for(const [error,status] of Object.entries({invalid:400,limit:429,too_large:413,unavailable:503})){
    rpc.result={ok:false,error,private:'sensitive'};
    await expect(create,status,error);
    await verify(create.action,{payload,proof});
  }
  for(const result of ['offline',500,429,null,{error:'private details'},{ok:true,status:'approved'}]){
    rpc.result=result;
    await expect(poll,result===429?429:503,result===429?'limit':'unavailable');
    calls.shift();
  }
  const old=server({SUPABASE_SERVICE_ROLE_KEY:'legacy-test'});
  assert.equal((await old.request({action:'transfer-cancel',id,proof})).status,200);
  await old.verify('transfer-cancel',{id,proof},true);
  await server({}).expect(start,503,'unavailable');
  console.log('Student access Edge · CORS, scoped proofs, approval, guest transfer, payload limits, errors OK');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
