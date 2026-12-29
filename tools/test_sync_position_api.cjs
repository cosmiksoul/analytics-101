// Node 24. Run the Edge handler in memory with a fake versioned RPC, no accounts or network.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const path = require('node:path');
const vm = require('node:vm');
const {isDeepStrictEqual} = require('node:util');
const read = file => readFileSync(path.join(__dirname, '../supabase/functions/course-sync', file), 'utf8');
const origin = 'http://127.0.0.1:8517';
const env = {SUPABASE_URL:'https://test.invalid', SUPABASE_SERVICE_ROLE_KEY:'fake'};
const calls = [];
let handleRequest, concurrent;
let state = {version:0, data:{}};
async function rpc(url, options) {
  assert.equal(url, env.SUPABASE_URL + '/rest/v1/rpc/a101_service');
  const {op, args} = JSON.parse(options.body);
  calls.push(op);
  if (op === 'read') return Response.json(state);
  assert.equal(op, 'write');
  if (concurrent) {
    state = {version:state.version + 1, data:concurrent};
    concurrent = undefined;
  }
  if (!isDeepStrictEqual(state.data, args.data)) {
    if (args.version !== state.version) return Response.json({...state, conflict:true});
    state = {version:state.version + 1, data:args.data};
  }
  return Response.json(state);
}
const source = ['awards.js', 'state.ts', 'index.ts'].map(read).join('\n')
  .replace(/^import .*;$/gm, '').replaceAll('export function ', 'function ');
vm.runInNewContext(stripTypeScriptTypes(source, {mode:'transform'}), {
  Deno:{env:{get:k=>env[k]}, serve:fn=>{handleRequest=fn}},
  AbortSignal, TextEncoder, Response, crypto, fetch:rpc
});
const modern = {positions:1, awards:1, signupBadge:1};
async function request(body, status=200) {
  const res = await handleRequest(new Request(env.SUPABASE_URL, {method:'POST',
    headers:{origin, 'content-type':'application/json', 'x-course-session':'0'.repeat(64)},
    body:JSON.stringify(body)}));
  assert.equal(res.status, status, JSON.stringify(body).slice(0,200));
  return res.json();
}
const write = (data, features=modern, version=state.version) =>
  request({op:'write', ...features, version, data});

async function test() {
  const key = 'position/product', position = 'da-11-5#code';
  const outside = {path:'product', last:'ml-2-2#code#'};
  const visible = {...outside, 'badge/map':1};
  const full = {...visible, [key]:position};
  assert.deepEqual(await write(full), {version:1, data:full, positions:1, signupBadge:1});
  assert.deepEqual(calls, ['write']);
  for (const [features, data] of [[modern, full], [{awards:1}, visible],
    [{positions:1}, {...outside, [key]:position}], [{}, outside]]) {
    const r = await request({op:'read', ...features});
    assert.deepEqual(r.data, data);
    assert.equal(r.positions, features.positions);
  }
  const before = calls.length;
  const invalid = [{[key]:position}, {...full, path:'bi'}, {...full, 'position/bi':'bi-1-1#'},
    {path:'unknown', 'position/unknown':position}, {'position/undefined':position},
    ...[1, null, {}, [position], 'da-11-5', 'da-11-5#code#product', 'da-11-5#'+'a'.repeat(41),
      'da-0-5#', 'xx-1-1#', 'da-11-5#private text', 'da-11-5#https://test.invalid']
      .map(value => ({...full, [key]:value}))];
  for (const data of invalid)
    assert.deepEqual(await request({op:'write', ...modern, version:1, data}, 400), {error:'invalid'});
  assert.equal(calls.length, before);

  // A tab unaware of either feature cannot erase or forge hidden fields.
  const old = {...outside, 'mark/da-1-1':1};
  const saved = await write({...old, [key]:'da-3-1#', 'badge/pin':1}, {});
  assert.deepEqual(calls.slice(-2), ['read', 'write']);
  assert.deepEqual(saved, {version:2, data:old});
  assert.deepEqual(state.data, {...old, [key]:position, 'badge/map':1});
  await write({...visible, last:'da-11-4##product'}, {awards:1});
  assert.equal(state.data[key], 'da-11-4#');
  await write(visible, {awards:1});
  assert.equal(state.data[key], 'da-11-4#');
  await write({...visible, path:'bi'}, {awards:1});
  assert.ok(!Object.hasOwn(state.data, key));
  await write({...full, [key]:'da-11-5#'}, {positions:1});
  assert.equal(state.data[key], 'da-11-5#');
  assert.equal(state.data['badge/map'], 1);
  await write({}, {});
  assert.deepEqual(state.data, {'badge/map':1});
  await write(full);
  await write(visible);
  assert.deepEqual(state.data, visible);

  // The legacy read must not bypass a concurrent device's version check.
  const version = state.version;
  concurrent = full;
  const conflict = await write(old, {});
  assert.deepEqual(conflict, {version:version+1, data:outside, conflict:true});
  assert.deepEqual(state.data, full);
  const fresh = await write(visible, modern, version);
  assert.deepEqual(fresh, {version:version+1, data:full, conflict:true, positions:1, signupBadge:1});
  assert.deepEqual(state.data, full);
  assert.equal((await write(old, {}, version)).conflict, true);
  assert.deepEqual(state.data, full);

  // An unchanged last value may predate the explicit position.
  const sameRoute = {...visible, last:'da-11-3#code#product'};
  await write({...sameRoute, [key]:position});
  await write(sameRoute, {awards:1});
  assert.equal(state.data[key], position);
  const limit = {...sameRoute, ...Object.fromEntries(Array.from({length:1197}, (_, i) => ['sql/t'+i, 1]))};
  await request({op:'write', awards:1, version:state.version, data:limit}, 400);
  assert.equal(calls.at(-1), 'read');
  assert.equal(state.data[key], position);
  // A tab with the previous badge catalog can neither unlock nor erase signup.
  const prior = {positions:1, awards:1}, registered = {...full, 'badge/signup':1};
  assert.deepEqual((await write(registered, prior)).data, full);
  assert.deepEqual(state.data, full);
  assert.deepEqual((await write(registered)).data, registered);
  assert.deepEqual((await request({op:'read', ...prior})).data, full);
  assert.deepEqual((await write(visible, prior)).data, visible);
  assert.deepEqual(state.data, {...visible, 'badge/signup':1});
  await request({op:'write', ...modern, version:state.version, data:{'badge/signup':2}}, 400);
  console.log('Active route position, legacy clients, awards, validation and concurrent writes OK');
}
module.exports = test;
if (require.main === module) test().catch(error => {console.error(error); process.exitCode = 1;});
