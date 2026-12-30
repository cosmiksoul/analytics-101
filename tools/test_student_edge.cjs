// Node 24. Execute the deployed handler source with synthetic sessions and a local RPC stub.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const {createHash,webcrypto} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');
const source = readFileSync(path.join(__dirname,'../supabase/functions/student-reminders/index.ts'),'utf8');
const origin = 'https://cosmiksoul.github.io', local = 'http://127.0.0.1:8517';
const session = 'beef'.repeat(16), proof = createHash('sha256').update(session).digest('hex');
const hook = 'X-Telegram-Bot-Api-Secret-Token', key = 'a101'.repeat(8);
const account = {origin,'x-course-session':session}, telegram = {[hook]:key};
const ticket = 'dfb49d25-ec31-40f8-8121-70bfca331ba1';
const message = {from:{id:42,is_bot:false,first_name:'Private'},chat:{type:'private',id:42},text:'/start '+ticket};
const update = {update_id:1,message};

function server(keys) {
  const calls=[], rpc={result:{linked:false}};
  const env={SUPABASE_URL:'https://test.invalid',...keys};
  let handler;
  vm.runInNewContext(stripTypeScriptTypes(source), {
    Deno:{env:{get:k=>env[k]},serve:f=>{handler=f}},
    crypto:webcrypto,AbortSignal,Headers,Request,Response,TextEncoder,TextDecoder,URL,
    fetch:async (url,init)=>{
      calls.push(new Request(url,init));
      if(rpc.result==='offline')throw Error('private details');
      if(rpc.result==='error')return new Response('private details',{status:500});
      return Response.json(rpc.result);
    }
  });
  async function request(headers, data, method='POST', raw) {
    return handler(new Request('https://test.invalid/functions/v1/student-reminders',{
      method,headers:{'Content-Type':'application/json; charset=utf-8',cookie:'private',...headers},
      body:method==='POST'?raw??JSON.stringify(data):undefined
    }));
  }
  async function verify(name,body) {
    assert.equal(calls.length,1);
    const call=calls.shift();
    assert.equal(call.url,'https://test.invalid/rest/v1/rpc/a101_student_'+name);
    assert.equal(call.method,'POST');
    for(const h of ['cookie','origin','x-course-session',hook])assert.ok(!call.headers.has(h),h);
    assert.deepEqual(await call.json(),body);
    return call;
  }
  return {request,calls,rpc,verify};
}

async function test() {
  const {request,calls,rpc,verify}=server({SUPABASE_SECRET_KEYS:'{"default":"service-test"}',
    SUPABASE_SERVICE_ROLE_KEY:'legacy-test'});
  for(const host of [origin,local]){
    const r=await request({origin:host},null,'OPTIONS');
    assert.equal(r.status,204);
    assert.equal(r.headers.get('access-control-allow-origin'),host);
    assert.match(r.headers.get('access-control-allow-headers'),/x-course-session/i);
  }
  const status={action:'status'};
  assert.equal((await request(account,status,'GET')).status,405);
  assert.equal((await request({...account,'Content-Type':'text/plain'},status)).status,415);
  assert.equal((await request({...account,'content-length':'16400'},status)).status,413);
  assert.equal((await request(account,status,'POST','{')).status,400);
  assert.equal((await request({...account,...telegram},status)).status,403);
  assert.equal((await request({...telegram,'x-course-session':session},update)).status,403);
  for(const host of ['https://wrong.invalid','http://127.0.0.1:9999','null'])
    assert.equal((await request({...account,origin:host},status)).status,403);
  assert.equal((await request({origin},status)).status,401);
  for(const token of [session.slice(1),session.toUpperCase(),'z'.repeat(64)])
    assert.equal((await request({origin,'x-course-session':token},status)).status,401);
  const save={time:'12:00',days:[1,3],timezone:'Europe/Minsk',enabled:true};
  for(const body of [null,[],{}, {action:'invalid'}, {...status,owner:'other'},
    {action:'login-setting',enabled:true,binding:ticket},{action:'save',...save,allowLogin:true},
    {action:'confirm',code:123456},{action:'confirm',code:'abc123'},{action:'confirm',code:'12345'},
    ...[{days:[]},{days:[0]},{days:[8]},{days:['1']},{days:[1,1]},{time:'24:00'},{time:'12:60'},
      {timezone:''},{enabled:'true'},{chat_id:1}].map(fields=>({action:'save',...save,...fields}))])
    assert.equal((await request(account,body)).status,400,JSON.stringify(body));
  assert.equal(calls.length,0);
  for(const action of ['status','link','confirm','save','test','unlink']){
    const input=action==='confirm'?{code:'012345'}:action==='save'?save:{};
    rpc.result=action==='link'?{url:'https://t.me/ExampleBot?start='+ticket}:{linked:action!=='unlink'};
    const res=await request(account,{action,...input});
    assert.equal(res.status,200,action);
    assert.equal(res.headers.get('access-control-allow-origin'),origin);
    assert.deepEqual(await res.json(),rpc.result);
    const call=await verify('account',{action,proof,input});
    assert.equal(call.headers.get('apikey'),'service-test');
  }
  for(const [error,http] of Object.entries({expired:401,limit:429,invalid:400,linked:409,code:400,
    blocked:409,complete:409,unavailable:503})){
    rpc.result={error};
    const res=await request(account,status);
    assert.equal(res.status,http,error);
    assert.equal((await res.json()).error,error);
    await verify('account',{action:'status',proof,input:{}});
  }

  // Telegram has no browser origin. Messages outside the private command surface are ignored.
  for(const headers of [{},{[hook]:'bad'},{[hook]:key.toUpperCase()}])
    assert.equal((await request(headers,update)).status,403);
  assert.equal((await request({...telegram,'content-length':'12'},
    {...update,extra:'я'.repeat(8192)})).status,400);
  for(const u of [
    {update_id:2,edited_message:message},{...update,update_id:-1},
    ...[{forward_origin:{type:'user'}},{forward_date:1},{chat:{id:42,type:'group'}},
      {chat:{id:42,type:'supergroup'}},{via_bot:{id:73}}]
      .flatMap(patch=>['/continue','/pause','/resume','/schedule'].map(text=>({...update,message:{...message,text,...patch}}))),
    ...[{chat:{id:42,type:'group'}},{chat:{id:73,type:'private'}},{from:{id:42,is_bot:true}},
      {forward_origin:{type:'user'}},{via_bot:{}},{text:'/stats'},{text:'/stats@course_stat_bot'},
      {text:'/start@other_bot '+ticket},{text:'/stop@other_bot'},
      {text:'/Continue'},{text:'/continue@other_bot'},{text:'/continue@analytics_101_bot extra'},
      {text:'/continue '+ticket},{text:'/continue extra'},{text:'/start two words'},
      {text:'/pause 1'},{text:'/pause@analytics_101_bot extra'},{text:'/pause@other_bot'},
      {text:'/resume 1'},{text:'/resume@analytics_101_bot extra'},{text:'/resume@other_bot'},
      {text:'/schedule 1'},{text:'/schedule@analytics_101_bot extra'},{text:'/schedule@other_bot'},
      {text:'/sched'},{text:'/Schedule'},
      {text:'/start '+'a'.repeat(65)},
      {text:'/transfer extra'},{text:'/transfer@course_stat_bot'},
      {text:'/stop extra'},{text:'Hello'}].map(patch=>({...update,message:{...message,...patch}}))
  ]){
    assert.equal((await request(telegram,u)).status,200);
    assert.equal(calls.length,0,JSON.stringify(u));
  }
  rpc.result={};
  for(const [text,command,ticket_code] of [
    ['/start '+ticket,'start',ticket],['/start','start',''],['/stop','stop',''],
    ['/start@analytics_101_bot '+ticket,'start',ticket],['/stop@analytics_101_bot','stop',''],
    ['/continue','continue',''],['/continue@analytics_101_bot','continue',''],
    ['/pause','pause',''],['/pause@analytics_101_bot','pause',''],
    ['/resume','resume',''],['/resume@analytics_101_bot','resume',''],
    ['/schedule','schedule',''],['/schedule@analytics_101_bot','schedule',''],
    ['/transfer','transfer',''],['/transfer@analytics_101_bot','transfer',''],
    ['/start login_'+ticket,'start','login_'+ticket],['/start transfer_'+ticket,'start','transfer_'+ticket],
    ['  /continue@Analytics_101_Bot\n','continue','']
  ]){
    const res=await request(telegram,{...update,message:{...message,text}});
    assert.equal(res.status,200);
    assert.equal(await res.text(),'');
    await verify('message',{hook_key:key,sender:42,event_id:1,command,ticket_code});
  }
  const nonce='b'.repeat(32);
  const cb={id:'132',data:'approve:'+nonce,from:message.from,
    message:{chat:message.chat,from:{id:88,is_bot:true,username:'analytics_101_bot'}}};
  for(const patch of [{id:123},{data:'approve:'+ticket},{data:'login:'+nonce},{message:null},
    {from:{...cb.from,id:43}},{from:{...cb.from,is_bot:true}},
    ...[{forward_origin:{}},{chat:{type:'group',id:42}},{from:{...cb.message.from,username:'other_bot'}}]
      .map(attrs=>({message:{...cb.message,...attrs}}))]){
    assert.equal((await request(telegram,{update_id:2,callback_query:{...cb,...patch}})).status,200);
    assert.equal(calls.length,0);
  }
  for(const command of ['approve','deny']){
    const callback_query={...cb,data:command+':'+nonce};
    assert.equal((await request(telegram,{update_id:2,callback_query})).status,200);
    await verify('message',{hook_key:key,sender:42,event_id:2,command,ticket_code:nonce+':132'});
  }
  const sched={...cb,data:'sched:'+nonce+':save',message:{...cb.message,message_id:123}};
  for(const patch of [
    {id:'123:0'},{from:{...cb.from,id:43}},{from:{...cb.from,is_bot:true}},
    {data:'sched:'+nonce.toUpperCase()+':save'},{data:'sched:'+nonce.slice(1)+':save'},
    {data:'sched:'+nonce},{data:'approve:'+nonce+':save'},
    ...['','_day','1day','SAVE','day-1','save:bad','a'.repeat(19)]
      .map(verb=>({data:'sched:'+nonce+':'+verb})),
    ...[undefined,null,0,-1,'123',0.5,10000000000,Number.MAX_SAFE_INTEGER+1]
      .map(message_id=>({message:{...sched.message,message_id}})),
    ...[{forward_origin:{}},{chat:{type:'private',id:43}},{chat:{type:'group',id:42}},
      {from:{...cb.message.from,is_bot:false}},{from:{...cb.message.from,username:'other_bot'}}]
      .map(attrs=>({message:{...sched.message,...attrs}}))
  ]){
    assert.equal((await request(telegram,{update_id:3,callback_query:{...sched,...patch}})).status,200);
    assert.equal(calls.length,0,JSON.stringify(patch));
  }
  for(const [verb,message_id] of [['d',1],['day_2',123],['a'.repeat(18),9999999999]]){
    const callback_query={...sched,data:'sched:'+nonce+':'+verb,message:{...sched.message,message_id}};
    const response=await request(telegram,{update_id:3,callback_query});
    assert.equal(response.status,200);
    assert.equal(await response.text(),'');
    await verify('message',{hook_key:key,sender:42,event_id:3,command:'sched',
      ticket_code:nonce+':'+verb+':132:'+message_id});
  }
  for(const mode of ['error','offline']){
    rpc.result=mode;
    for(const [headers,data] of [[telegram,update],[account,status]]){
      const res=await request(headers,data);
      assert.equal(res.status,503);
      assert.doesNotMatch(await res.text(),/private details/);
    }
  }
  const old=server({SUPABASE_SERVICE_ROLE_KEY:'legacy-test'});
  assert.equal((await old.request({...account,origin:local},status)).status,200);
  const call=await old.verify('account',{action:'status',proof,input:{}});
  assert.equal(call.headers.get('authorization'),'Bearer legacy-test');
  console.log('Student Edge · CORS, session proof, /start, /continue, /pause, /resume, /schedule, /stop, callbacks, errors OK');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
