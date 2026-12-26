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
const factory=vm.runInNewContext(fs.readFileSync('engine/sync/model.js','utf8')+'\ncourseModel',{localStorage:storage});
const {snapshot,project,materialize,merge,commit}=factory({
  files:{'da-3-2':'join','da-12-1':'audit'},labs:{ltv:['forecast'],sql:['march'],cases:{payments:4}},paths:{analyst:7,bi:4}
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
  last:'da-3-2#method#analyst','case/payments':3,'sql/march':1,'case/ltv-forecast':1});
assert.ok(!raw['a101-ltv-ok-unknown']);
assert.equal(materialize(raw,{})['a101-ltv-ok-forecast'],undefined);
assert.equal(materialize({},state)['a101-ltv-ok-forecast'],'1');
assert.deepEqual(clean(project(materialize({},state))),clean(state));
assert.deepEqual(clean(merge(state,state,{}).data),{});
assert.deepEqual(clean(merge(state,{},state).data),{});
assert.deepEqual(clean(merge(state,{},{}).data),{});
const remote={...state,'case/payments':4,path:'bi'};
delete remote['mark/da-3-2'];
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
console.log('Projection, privacy, two-way deletion, offline merge, conflict resolution and quota rollback OK');
