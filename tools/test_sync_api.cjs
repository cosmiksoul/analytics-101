// Opt-in integration test. Only use fresh accounts made by this process.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const url=process.env.A101_SYNC_URL;
assert(url && process.argv.includes('--live'),'Set A101_SYNC_URL and pass --live');
const origin='http://127.0.0.1:8517';
async function call(op,body={},token='',status=200) {
  const response=await fetch(url,{
    method:'POST',headers:{origin,'content-type':'application/json',...(token?{'x-course-session':token}:{})},
    body:JSON.stringify({op,...body}),signal:AbortSignal.timeout(24000)
  });
  const result=await response.json();
  assert.equal(response.status,status,op+' '+response.status+' '+(result.error||'unexpected'));
  return result;
}
const users=[];
async function create(){
  const login='qa_'+randomUUID().replaceAll('-','').slice(0,14),password=randomUUID();
  const a=await call('signup',{login,password});
  const u={login,password,token:a.token};
  users.push(u);
  assert.equal(a.login,login);assert.equal(a.version,0);assert.equal(a.linked,false);
  assert.ok(!a.email && !a.access_token && !a.refresh_token);
  return u;
}
async function test(){
  try{
    await call('read',{},'',401);
    const a=await create(),b=await create();
    const device=await call('signin',{login:a.login.toUpperCase(),password:a.password});
    const first={version:0,data:{'done/da-1-1':1,'mark/da-3-2':1}};
    assert.equal((await call('write',first,a.token)).version,1);
    assert.deepEqual((await call('read',{},device.token)).data,first.data);
    assert.equal((await call('write',first,device.token)).version,1);
    const stale=await call('write',{version:0,data:{path:'product'}},device.token);
    assert.ok(stale.conflict);assert.deepEqual(stale.data,first.data);
    assert.deepEqual((await call('read',{},b.token)).data,{});
    await call('write',{version:1,data:{notes:'must stay local'}},a.token,400);
    await call('logout',{},device.token);
    await call('read',{},device.token,401);
    const {code}=await call('rescue',{password:a.password},a.token);
    const next=randomUUID();
    await call('restore',{login:a.login,code,next});
    a.password=next;
    await call('read',{},a.token,401);
    a.token=(await call('signin',{login:a.login,password:a.password})).token;
    await call('restore',{login:a.login,code,next:randomUUID()},'',403);
    assert.deepEqual((await call('read',{},a.token)).data,first.data);
    console.log('Supabase: sign-up, login, two devices, privacy, conflict, logout, one-time recovery OK');
  } finally{
    for(const u of users){
      await call('delete',{password:u.password},u.token);
      await call('read',{},u.token,401);
    }
    console.log('Deleted test accounts:',users.length);
  }
}
test().catch(e=>{console.error(e.message);process.exitCode=1;});
