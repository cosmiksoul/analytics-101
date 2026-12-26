/* Local profile keys are separate from the deliberately small cloud schema. */
function courseModel(catalog) {
  const {files, paths, labs} = catalog;
  // В облаке каждое задание LTV — самостоятельный одношаговый кейс.
  // Генератор каталога проверяет, что имена этих кейсов зарезервированы.
  const ltv = labs.ltv || [];
  const sets = {'a101-done':'done','a101-marks':'mark','a101-practice':'task'};
  const extras = ['a101-notes','a101-recent','a101-repeats','a101-path-positions'];
  const keys = new Set([...Object.keys(sets), ...extras, 'a101-last','a101-path',
    'a101-path-starts','a101-route', ...labs.sql.map(id=>'a101-sql-ok-'+id),
    ...ltv.map(id=>'a101-ltv-ok-'+id),
    ...Object.keys(labs.cases).map(id=>'a101-case-'+id)]);
  const own = (obj,k) => Object.hasOwn(obj,k);
  function snapshot() {
    const raw = {};
    for(let i=0;i<localStorage.length;i++) {
      const k=localStorage.key(i);
      if(keys.has(k) || (k?.endsWith('-answers') && own(files,k.slice(0,-8)))) raw[k]=localStorage.getItem(k);
    }
    return raw;
  }
  function project(raw) {
    const data = {};
    const get = k => raw[k] ? JSON.parse(raw[k]) : null;
    for(const [k,type] of Object.entries(sets)) {
      const list=get(k)??[];
      if(!Array.isArray(list)) throw Error('storage');
      for(const id of list) if(typeof id==='string' && own(files,id)) data[type+'/'+id]=1;
    }
    const last=get('a101-last'), path=get('a101-path');
    if(last && typeof last.id==='string' && own(files,last.id)) {
      const section=typeof last.section==='string' && /^[a-z0-9-]{1,40}$/.test(last.section)?last.section:'';
      data.last=[last.id,section,typeof last.path==='string' && own(paths,last.path)?last.path:''].join('#');
    }
    if(typeof path==='string' && own(paths,path)) data.path=path;
    if(['core','all'].includes(raw['a101-route'])) data.route=raw['a101-route'];
    const starts=get('a101-path-starts')||{};
    for(const [key,n] of Object.entries(starts)) if(own(paths,key)&&Number.isInteger(n)&&n>=0&&n<paths[key]) data['start/'+key]=n;
    for(const id of ltv) if(raw['a101-ltv-ok-'+id]==='1') data['case/ltv-'+id]=1;
    for(const key of labs.sql) if(raw['a101-sql-ok-'+key]==='1') data['sql/'+key]=1;
    for(const [key,max] of Object.entries(labs.cases)) {
      const n=get('a101-case-'+key);
      if(Number.isInteger(n)&&n>0&&n<=max) data['case/'+key]=n;
    }
    return data;
  }
  function materialize(raw,data) {
    const next={...raw}, before=project(raw);
    function save(k,v) {
      if(v===undefined) delete next[k]; else next[k]=JSON.stringify(v);
    }
    for(const [k,type] of Object.entries(sets)) {
      const list=Object.keys(files).filter(id=>data[type+'/'+id]===1);
      const old=JSON.parse(raw[k]||'[]');
      // Keep local order (including bookmarks) when the selected set is unchanged.
      if(old.length!==list.length || old.some(id=>!list.includes(id))) save(k,list.length?list:undefined);
    }
    if(data.last!==before.last) {
      const [id,section,path]=(data.last||'').split('#');
      save('a101-last',own(files,id)?{id,file:files[id],section:section||undefined,path:path||undefined}:undefined);
    }
    save('a101-path',own(paths,data.path)?data.path:undefined);
    if(data.route) next['a101-route']=data.route; else delete next['a101-route'];
    const starts={};
    for(const key of Object.keys(paths)) if(data['start/'+key]!==undefined) starts[key]=data['start/'+key];
    save('a101-path-starts',Object.keys(starts).length?starts:undefined);
    for(const id of ltv) save('a101-ltv-ok-'+id,data['case/ltv-'+id]===1?1:undefined);
    for(const key of labs.sql) save('a101-sql-ok-'+key,data['sql/'+key]);
    for(const key of Object.keys(labs.cases)) save('a101-case-'+key,data['case/'+key]);
    return next;
  }
  function equal(a,b) {
    return Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>a[k]===b[k]);
  }
  // Diff from the last acknowledged cloud snapshot. Absence after a previous
  // value represents a removal. A second device with old data cannot revive it.
  function merge(base,local,remote,choice) {
    const result={}, conflicts=[];
    for(const key of new Set([...Object.keys(local),...Object.keys(remote)])) {
      const l=local[key],r=remote[key],old=base[key];
      let value;
      if(l===old) value=r;
      else if(r===old || l===r) value=l;
      else if(key.startsWith('case/')) value=Math.max(l||0,r||0);
      else if(key==='last') value=l;
      else {
        conflicts.push(key);
        value=choice==='remote'?r:l;
      }
      if(value!==undefined) result[key]=value;
    }
    return {data:result,conflicts};
  }
  // Revert a partial switch if the browser refuses a write (for instance, quota).
  function commit(next,extra) {
    const current=snapshot(), writes=new Map();
    const pairs={...Object.fromEntries(Object.keys(current).map(k=>[k,null])), ...next, ...extra};
    try {
      for(const [k,v] of Object.entries(pairs)){
        const old=localStorage.getItem(k);
        if(v===old)continue;
        if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
        writes.set(k,old);
      }
    } catch {
      for(const [k,v] of [...writes].reverse()) {
        if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
      }
      throw Error('storage');
    }
    return [...writes.keys()];
  }
  return {snapshot,project,materialize,merge,equal,commit};
}
