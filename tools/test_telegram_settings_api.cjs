// Node 24. Exercise course-sync against an in-memory Auth and RPC transport.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const path = require('node:path');
const vm = require('node:vm');
const source = ['awards.js','state.ts','index.ts']
  .map(file=>readFileSync(path.join(__dirname,'../supabase/functions/course-sync',file),'utf8'))
  .join('\n').replace(/^import .*;$/gm,'').replaceAll('export function ','function ');
const env = {SUPABASE_URL:'https://test.invalid',SUPABASE_SERVICE_ROLE_KEY:'service',
  SUPABASE_ANON_KEY:'anonymous',A101_SMTP_READY:'true'};
const token='cd'.repeat(32), hash=x=>createHash('sha256').update(x).digest('hex');
const proof=hash(token), id='42c2a2d7-e5db-49f8-8237-ed77ceb68ff5';
const binding='1e2ca667-452b-4462-990b-6b5246f79b3c', other='82397340-e780-4e29-b07c-a92c5fb7461a';
const password='test-password', next='updated-password', login='reader', email='reader@example.org';
const user={id,email,app_metadata:{a101_login:login}}, session={user,access_token:'temporary'};
const remote='/rest/v1/rpc/a101_', auth='/auth/v1/';
const enabled={op:'telegram-login',binding,enabled:true,password};
const spoof={owner:other,id:other,login:'stranger',email:'other@example.org',proof:'ab'.repeat(32),chat_id:123};

let handler, calls, replies;
async function fetchStub(url,options) {
  const {method,body,headers}=options;
  const [result,status=200]=replies[calls.length]??[null,500];
  calls.push({url,method,body:JSON.parse(body),auth:headers.Authorization,key:headers.apikey});
  return Response.json(result,{status});
}
vm.runInNewContext(stripTypeScriptTypes(source,{mode:'transform'}),{
  Deno:{env:{get:key=>env[key]},serve:f=>{handler=f}},AbortSignal,TextEncoder,Response,crypto,fetch:fetchStub
});

// Assert outbound calls outside the handler, where its error handling cannot swallow failures.
async function check(body,steps,status=200,error,sessionToken=token) {
  calls=[];
  replies=steps.map(step=>step.slice(2));
  const res=await handler(new Request(env.SUPABASE_URL,{method:'POST',
    headers:{origin:'http://127.0.0.1:8517','content-type':'application/json','x-course-session':sessionToken},
    body:JSON.stringify(body)}));
  assert.equal(calls.length,steps.length,JSON.stringify(calls.map(call=>call.url)));
  for(const [i,[route,expected,,,credential='service']] of steps.entries()){
    const actual=calls[i];
    assert.equal(actual.url,env.SUPABASE_URL+route);
    assert.equal(actual.method,route.startsWith(auth+'admin/users/')?'PUT':'POST');
    assert.equal(actual.auth,'Bearer '+credential);
    assert.equal(actual.key,credential==='service'?'service':'anonymous');
    if(typeof expected==='function')expected(actual.body);
    else assert.deepEqual(actual.body,expected);
  }
  assert.equal(res.status,status);
  assert.deepEqual(await res.json(),error?{error}:{ok:true});
}
const service=(op,args,result)=>[remote+'service',{op,args},result];
const limit=(label,value,max,allowed=true)=>service('limit',{bucket:hash('service:'+label+':'+value),max},allowed);
const read=service('read',{digest:proof},{id,login,data:{}});
const settings=[read,limit('settings',id,12)];
const lookup=service('lookup',{login},{id,email});
const authorize=[auth+'token?grant_type=password',{email,password},session,200,'anonymous'];
const logout=[auth+'logout?scope=local',{},true,200,'temporary'];
const setting=(input,result={ok:true})=>[remote+'student_account',{action:'login-setting',proof,input},result];
const on={binding,enabled:true}, off={binding,enabled:false};
const update=[auth+'admin/users/'+id,{password:next},user];
const revoke=[remote+'student_access',{op:'reset-login',args:{id}},true];
const invalidate=[remote+'rescue',body=>{
  assert.match(body.proof,/^[a-f0-9]{64}$/);
  assert.deepEqual(body,{proof:body.proof,issue:true,uid:id});
},true];

async function test() {
  // Only a fresh password grant belonging to the current session can opt in.
  await check(enabled,[],401,'expired','');
  await check(enabled,[service('read',{digest:proof},null)],401,'expired');
  await check(enabled,[read,limit('settings',id,12,false)],429,'limit');
  for(const patch of [{enabled:'true'},{enabled:1},{enabled:null},{binding:null},
    {binding:'bad'},{binding:[binding]},{binding:binding.slice(1)}])
    await check({...enabled,...patch},settings,400,'invalid');
  for(const value of [undefined,'short'])
    await check({...enabled,password:value},[...settings,lookup],400,'password');
  await check(enabled,[...settings,lookup,[authorize[0],authorize[1],{},400,'anonymous']],403,'credentials');
  await check(enabled,[...settings,lookup,[authorize[0],authorize[1],
    {...session,user:{...user,id:other}},200,'anonymous'],logout],403,'credentials');
  await check(enabled,[...settings,service('lookup',{login},{id:other,email}),
    [authorize[0],authorize[1],{...session,user:{...user,id:other}},200,'anonymous'],logout],403,'credentials');
  await check({...enabled,...spoof},[...settings,lookup,authorize,setting(on),logout]);
  await check({...enabled,binding:other},[...settings,lookup,authorize,
    setting({...on,binding:other},{error:'invalid'}),logout],400,'invalid');
  await check(enabled,[...settings,lookup,authorize,setting(on,{error:'expired'}),logout],401,'expired');
  await check(enabled,[...settings,lookup,authorize,[...setting(on),500],logout],503,'unavailable');
  await check({op:'telegram-login',...off,...spoof},[...settings,setting(off)]);
  await check({op:'reset-login',args:{id:other},password},[...settings,lookup,authorize,logout],400,'invalid');

  // Either recovery path must disable Telegram sign-in for the verified account only.
  const ip=limit('ip','shared',60), code='a1'.repeat(16);
  const restore={op:'restore',next,code,login,id:other,owner:other};
  const rescue=[remote+'rescue',{uid:id,proof:hash(code),issue:false}];
  const recovery=[ip,limit('login',login,15),lookup];
  await check(restore,[...recovery,[...rescue,false]],403,'code','');
  await check(restore,[...recovery,[...rescue,true],update,revoke,invalidate],200,undefined,'');
  const reset={op:'reset',email,next,code:'123456',id:other,owner:other};
  const verify=[auth+'verify',{type:'recovery',email,token:reset.code}];
  const mail=[ip,limit('recovery',email,8)];
  await check(reset,[...mail,[...verify,{},400,'anonymous']],403,'code','');
  await check(reset,[...mail,[...verify,{...session,user:{...user,email:spoof.email}},200,'anonymous'],logout],400,'code','');
  const verified=[...mail,[...verify,session,200,'anonymous']];
  await check(reset,[...verified,update,revoke,invalidate,logout],200,undefined,'');
  await check(reset,[...verified,update,[...revoke,500],logout],503,'unavailable','');
  console.log('Telegram login settings · session, binding, password, recovery, owner isolation OK');
}
module.exports=test;
if(require.main===module)test().catch(error=>{console.error(error);process.exitCode=1;});
