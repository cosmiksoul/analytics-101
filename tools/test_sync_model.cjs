// No network. Run from the course root with node tools/test_sync_model.cjs.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const store=new Map();
let denied;
const storage={
  get length(){return store.size},
  key:i=>[...store.keys()][i],
  getItem:k=>store.get(k)??null,
  setItem(k,v){if(denied===k)throw Error('quota');store.set(k,v)},
  removeItem:k=>store.delete(k)
};
const helpers=fs.readFileSync(__dirname+'/../supabase/functions/course-sync/awards.js','utf8').replaceAll('export function ', 'function ');
const factory=vm.runInNewContext(helpers+'\n'+fs.readFileSync(__dirname+'/../engine/sync/model.js','utf8')+'\ncourseModel',{localStorage:storage});
const {snapshot,project,materialize,merge,commit}=factory({
  files:{'da-3-2':'join','da-12-1':'audit'},labs:{ltv:['forecast'],sql:['march'],cases:{payments:4}},paths:{analyst:[[],[],[],[],[],[],['da-3-2']],bi:[['da-12-1']]}
});
const clean=o=>JSON.parse(JSON.stringify(o));
const put=(key,v)=>store.set(key,JSON.stringify(v));
put('a101-marks',['da-3-2']);
put('a101-practice',['da-12-1']);
put('a101-path','analyst');
put('a101-path-positions',{analyst:{id:'da-3-2',section:'code'}});
put('a101-path-starts',{analyst:6});
put('a101-case-payments',3);
put('a101-sql-ok-march',1);
put('a101-ltv-ok-forecast',1);
put('a101-ltv-ok-unknown',1);
put('a101-last',{id:'da-3-2',section:'method',title:'private',path:'analyst'});
put('a101-notes',[{text:'private'}]);put('da-3-2-answers',{question:2});
put('a101-repeats',{local:'private'});put('a101-recent',[{local:'private'}]);
put('quackbook.sqlHistory',['private']);put('a101-cloud-v1',{token:'private'});
const raw=snapshot(), state=project(raw);
assert.ok(!raw['quackbook.sqlHistory']&&!raw['a101-cloud-v1']);
assert.ok(raw['da-3-2-answers']);
assert.ok(raw['a101-path-positions']);
assert.deepEqual(clean(state),{'mark/da-3-2':1,'task/da-12-1':1,path:'analyst','start/analyst':6,
  last:'da-3-2#method#analyst','position/analyst':'da-3-2#method','case/payments':3,'sql/march':1,'case/ltv-forecast':1});
assert.ok(!raw['a101-ltv-ok-unknown']);
assert.equal(materialize(raw,{})['a101-ltv-ok-forecast'],undefined);
assert.equal(materialize({},state)['a101-ltv-ok-forecast'],'1');
assert.deepEqual(clean(project(materialize({},state))),clean(state));
assert.deepEqual(clean(merge(state,state,{}).data),{});
assert.deepEqual(clean(merge(state,{},state).data),{});
assert.deepEqual(clean(merge(state,{},{}).data),{});
// Only the selected path has a cloud position. Older servers receive the old schema.
const detached={...raw,'a101-last':JSON.stringify({id:'da-12-1',section:'method'}),
  'a101-path-positions':JSON.stringify({analyst:{id:'da-3-2',section:'code',title:'private'},bi:{id:'da-12-1',section:'intro'}})};
const off=project(detached), pos='position/analyst';
assert.equal(off.last,'da-12-1#method#');
assert.equal(off[pos],'da-3-2#code');
assert.equal(off['position/bi'],undefined);
assert.equal(project(detached,false)[pos],undefined);
assert.ok(!JSON.stringify(off).includes('private'));
const fresh=materialize({},off);
assert.deepEqual(JSON.parse(fresh['a101-path-positions']),{analyst:{id:'da-3-2',section:'code'}});
assert.deepEqual(clean(project(fresh)),clean(off));
assert.deepEqual(clean(project(materialize(detached,project(detached,false)))),clean(off));
assert.equal(project({...detached,'a101-path':'""'})[pos],undefined);
for(const value of ['invalid','null','{"analyst":{"id":"da-12-1"}}','{"analyst":{"id":"fake"}}']) {
  assert.equal(project({...detached,'a101-path-positions':value})[pos],undefined);
}
const localPage={...off,[pos]:'da-3-2#idea'}, cloudPage={...off,[pos]:'da-3-2#check'};
assert.equal(merge(off,off,cloudPage).data[pos],cloudPage[pos]);
// Opening an unchanged older profile must not roll the cloud cursor back.
const legacy={path:'analyst',last:'da-3-2#idea#analyst'};
const oldBrowser={...legacy,[pos]:'da-3-2#idea'};
assert.equal(merge(legacy,oldBrowser,off).data[pos],off[pos]);
assert.equal(merge(legacy,oldBrowser,legacy).data[pos],oldBrowser[pos]);
const readOffline={...legacy,last:'da-3-2#check#analyst',[pos]:'da-3-2#check'};
assert.equal(merge(legacy,readOffline,off).data[pos],readOffline[pos]);
assert.equal(merge(off,localPage,cloudPage).data[pos],localPage[pos]);
assert.deepEqual(clean(merge(off,localPage,cloudPage).conflicts),[]);
const changedPath={...off,path:'bi','position/bi':'da-12-1#intro'};
delete changedPath[pos];
const switched=merge(off,localPage,changedPath).data;
assert.equal(switched[pos],undefined);
assert.equal(switched['position/bi'],'da-12-1#intro');
const other=JSON.parse(materialize(detached,switched)['a101-path-positions']);
assert.equal(other.analyst.id,'da-3-2');
assert.equal(other.bi.id,'da-12-1');
console.log('Active path, detours, legacy snapshots and simultaneous reading OK');
const remote={...state,'case/payments':4,path:'bi'};
delete remote['mark/da-3-2'];
delete remote[pos];
const local={...state,'case/payments':2,path:'product','done/da-12-1':1};
const m=merge(state,local,remote,'remote');
assert.deepEqual(clean(m.conflicts),['path']);
assert.deepEqual(clean(m.data),{...remote,'done/da-12-1':1});
assert.equal(merge(state,local,remote,'local').data.path,'product');
const before=[...store.entries()].sort();
denied='a101-cloud-v1';
assert.throws(()=>commit(materialize(raw,m.data),{[denied]:'other'}),/storage/);
assert.deepEqual([...store.entries()].sort(),before);
denied=undefined;
commit(materialize(raw,m.data),{});
assert.equal(storage.getItem('a101-marks'),null);
assert.equal(storage.getItem('da-3-2-answers'),raw['da-3-2-answers']);
assert.ok(storage.getItem('quackbook.sqlHistory'));
const badgeKey='a101-badges-v1',day=Math.floor(Date.now()/86400000);
const guest={won:['map','consent','survey','map','unknown','user text'],last:day-2,chain:5,best:5};
const rawGuest={[badgeKey]:JSON.stringify(guest),'a101-stats-choice-v1':'on'};
const guestData=project(rawGuest);
assert.deepEqual(clean(guestData),{'badge/map':1,'badge/consent':1,'badge/survey':1,'streak-best':5,['streak/'+(day-2)]:5});
const deviceA=project({[badgeKey]:JSON.stringify({...guest,last:day,chain:1,previous:[[day-2,5]]})});
const deviceB={'badge/replay':1,'streak-best':2,['streak/'+(day-1)]:2};
const joined=merge(guestData,deviceA,deviceB);
assert.deepEqual(clean(joined.conflicts),[]);
const expected={'badge/map':1,'badge/consent':1,'badge/survey':1,'badge/replay':1,
  'badge/streak-3':1,'badge/streak-7':1,'streak-best':7,['streak/'+day]:7};
assert.deepEqual(clean(joined.data),expected);
assert.deepEqual(clean(merge(guestData,deviceB,deviceA).data),expected);
assert.deepEqual(clean(merge(joined.data,joined.data,joined.data).data),expected);
const newProfile=materialize({},joined.data);
assert.equal(newProfile['a101-stats-choice-v1'],undefined);
assert.equal(newProfile['a101-survey-hidden'],undefined);
assert.deepEqual(clean(project(newProfile)),expected);
const afterGap=merge({},joined.data,{['streak/'+(day-36)]:15,'streak-best':15}).data;
assert.equal(afterGap['streak-best'],15);
assert.equal(afterGap['streak/'+day],7);
assert.equal(afterGap['streak/'+(day-36)],undefined);
assert.equal(afterGap['badge/streak-14'],1);
assert.deepEqual(clean(project({[badgeKey]:'corrupt'})),{});
console.log('Two offline devices, alternating days, sticky badges, private settings and series retention OK');
console.log('Projection, privacy, two-way deletion, offline merge, conflict resolution and quota rollback OK');
