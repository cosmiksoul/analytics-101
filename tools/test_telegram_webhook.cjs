// Node 24. Run the Edge Function in memory, with no network or real credentials.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const path = require('node:path');
const vm = require('node:vm');
const source = readFileSync(path.join(__dirname,'../supabase/functions/telegram-stats/index.ts'),'utf8');
const code = stripTypeScriptTypes(source);
const secret = 'ab12'.repeat(8);
const tokenHeader = 'X-Telegram-Bot-Api-Secret-Token';
const sender = 4294967303;
const message = {chat:{type:'private',id:sender},from:{id:sender,is_bot:false,first_name:'Private'},
  text:'/stats',message_id:5};
const update = {update_id:41,message};

function server(keys) {
  let handle;
  const env = {SUPABASE_URL:'https://test.invalid',...keys};
  const calls = [];
  const mock = {result:true};
  vm.runInNewContext(code, {
    Deno:{env:{get:k=>env[k]}, serve:f=>{handle=f}},
    AbortSignal, Headers, TextDecoder, TextEncoder, Request, Response, URL,
    fetch:async (url,init)=>{
      calls.push(new Request(url,init));
      if(mock.result==='offline')throw Error('internal failure');
      if(mock.result==='error')return new Response('internal error',{status:500});
      return Response.json(mock.result);
    }
  });
  async function request(data=update,opts={}) {
    const headers = new Headers({'content-type':'application/json; charset=utf-8',[tokenHeader]:secret,
      cookie:'private',...opts.headers});
    if(opts.missing)headers.delete(tokenHeader);
    const method = opts.method||'POST';
    const body = method==='GET'?undefined:opts.raw??JSON.stringify(data);
    return handle(new Request('https://hook.invalid/',{method,headers,body}));
  }
  return {request,calls,mock};
}

async function test() {
  const {request,calls,mock} = server({SUPABASE_SECRET_KEYS:'{"default":"private-key"}',
    SUPABASE_SERVICE_ROLE_KEY:'legacy-key'});
  assert.equal((await request(update,{method:'GET'})).status,405);
  assert.equal((await request(update,{missing:true})).status,403);
  for(const token of [secret.slice(1),secret+'a',secret.toUpperCase(),'z'.repeat(32)])
    assert.equal((await request(update,{headers:{[tokenHeader]:token}})).status,403);
  assert.equal((await request(update,{headers:{'content-type':'text/plain'}})).status,415);
  assert.equal((await request(update,{raw:'{'})).status,400);
  // An undersized Content-Length cannot hide a UTF-8 body larger than 16 KiB.
  const large = {...update,extra:'я'.repeat(8192)};
  for(const headers of [{},{'content-length':'45'}])
    assert.ok([400,413].includes((await request(large,{headers})).status));

  const ignored = [
    {edited_message:message,update_id:42},{channel_post:message,update_id:42},
    ...[-1,0.5,'45',undefined,Number.MAX_SAFE_INTEGER+1].map(update_id=>({message,update_id})),
    ...[0,-1,2.5,'15',Number.MAX_SAFE_INTEGER+1].map(id=>({...update,message:{...message,
      chat:{type:'private',id},from:{id,is_bot:false}}})),
    ...[{from:{id:1,is_bot:false}},{from:{id:sender,is_bot:true}},{from:{id:sender}},
      {via_bot:{id:1}},{forward_origin:{type:'user'}},
      ...['group','channel','supergroup'].map(type=>({chat:{type,id:sender}})),
      ...['/stats 1','/stats@other_bot','/status','/statsx','hello /stats','/start'].map(text=>({text}))
    ].map(patch=>({...update,message:{...message,...patch}}))
  ];
  for(const u of ignored)assert.equal((await request(u)).status,200,JSON.stringify(u));
  assert.equal(calls.length,0);
  for(const [i,text] of ['/stats','  /stats@Course_Stat_Bot\n'].entries()){
    mock.result = i===0;
    const res = await request({update_id:i,message:{...message,text}});
    assert.equal(res.status,200);
    assert.equal(await res.text(),'');
    const rpc = calls[i];
    assert.equal(rpc.url,'https://test.invalid/rest/v1/rpc/a101_telegram_stats');
    assert.equal(rpc.method,'POST');
    assert.equal(rpc.headers.get('apikey'),'private-key');
    assert.ok(!rpc.headers.has('cookie') && !rpc.headers.has(tokenHeader));
    assert.deepEqual(await rpc.json(),{hook_secret:secret,sender,event_id:i});
  }
  assert.equal(calls.length,2);
  for(const failure of ['offline','error']){
    mock.result=failure;
    const res=await request();
    assert.equal(res.status,503);
    assert.ok(!(await res.text()).includes('internal'));
  }
  const legacy=server({SUPABASE_SERVICE_ROLE_KEY:'legacy-key'});
  assert.equal((await legacy.request()).status,200);
  assert.equal(legacy.calls[0].headers.get('apikey'),'legacy-key');
  assert.equal(legacy.calls[0].headers.get('authorization'),'Bearer legacy-key');
  console.log('Telegram /stats · webhook filters, body limit, RPC payload and retries OK');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
