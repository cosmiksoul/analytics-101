// Optional local integration test with @electric-sql/pglite. No Supabase credentials.
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../supabase/migrations');
const sql=name=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.endsWith('_'+name+'.sql'))),'utf8');

(async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key,email text, raw_app_meta_data jsonb);`);
    await db.exec(sql('course_sync'));
    await db.exec(sql('public_badge_profiles'));
    const a='a'.repeat(64),b='b'.repeat(64);
    await db.exec(`insert into auth.users values (gen_random_uuid(),'test@example.test','{"a101_login":"one"}'),
      (gen_random_uuid(),'two@example.test','{"a101_login":"two"}');
      insert into a101.devices (owner,digest) select owner,repeat(case login when 'one' then 'a' else 'b' end,64) from a101.accounts;
      update a101.accounts set data='{"badge/map":1,"badge/survey":1,"badge/consent":1,"task/da-1-2":1,"streak-best":4,"last":"private"}' where login='one';
      set role service_role;`);
    const call=async(op,args={})=>(await db.query('select public.a101_profile($1,$2)::jsonb profile',[op,JSON.stringify(args)])).rows[0].profile;
    const view=key=>call('view-profile',{key});
    assert.deepEqual(await call('get-profile',{digest:a}),{key:null});
    assert.equal(await call('publish-profile',{digest:'unknown'}),null);
    const first=await call('publish-profile',{digest:a,participation:false});
    assert.deepEqual(await view(first.key),{badges:['map']});
    // Upgrade an existing anonymous link in place.
    await db.exec('reset role;');
    await db.exec(sql('public_profile_identity'));
    await db.exec('set role service_role;');
    assert.deepEqual(await view(first.key),{badges:['map']});
    const change=(digest,key,nickname,avatar)=>call('update-profile',{digest,key,nickname,avatar,participation:true});
    assert.equal(await change('expired',first.key,'Чужой','bear'),null);
    assert.deepEqual(await change(b,first.key,'Чужой','bear'),{key:null});
    const identity={nickname:'Лиса 101',avatar:'fox'};
    assert.deepEqual(await change(a,first.key,identity.nickname,identity.avatar),{...first,...identity});
    assert.deepEqual(await view(first.key),{badges:['map'],...identity});
    await assert.rejects(change(a,first.key,'Тест','https://invalid.test'),/check constraint/);
    await assert.rejects(change(a,first.key,'я'.repeat(25),null),/check constraint/);
    assert.deepEqual(await change(a,first.key,null,null),first);
    assert.deepEqual(await view(first.key),{badges:['map']});
    assert.deepEqual(await call('get-profile',{digest:b}),{key:null});
    await call('hide-profile',{digest:b,key:first.key});
    assert.deepEqual(await call('publish-profile',{digest:a,participation:true}),first);
    await call('hide-profile',{digest:a});
    assert.equal(await view(first.key),null);
    assert.deepEqual(await change(a,first.key,'Старый','owl'),{key:null});
    const second=await call('publish-profile',{digest:a,participation:true,...identity});
    assert.notEqual(first.key,second.key);
    assert.deepEqual(await change(a,first.key,'Старый','owl'),{key:null});
    assert.deepEqual(await view(second.key),{badges:['consent','map','survey'],...identity});
    const other=await call('publish-profile',{digest:b});
    assert.deepEqual(await change(b,second.key,'Чужой','owl'),{key:null});
    assert.deepEqual(await view(other.key),{badges:[]});
    assert.deepEqual(await call('get-profile',{digest:a}),second);
    for(const role of ['anon','authenticated']){
      await db.exec('set role '+role);
      await assert.rejects(view(second.key),/permission denied/);
      await assert.rejects(db.query('select * from a101.badge_profiles'),/permission denied/);
    }
    await db.exec("reset role; delete from auth.users where email='test@example.test';set role service_role;");
    assert.equal(await view(second.key),null);
    console.log('Postgres OK: legacy link, nickname, avatar, owner-only edits, privacy, permissions, revocation and cascade');
  } finally {await db.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1;});
