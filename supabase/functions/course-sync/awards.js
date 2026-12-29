// Shared by course-sync, the offline cabinet and the hosted client. No DOM or storage access.
const badgeCodes = new Set([
  'first','task-1','task-5','task-25','sql-1','sql-17','ltv-1','ltv-6','cases-1','cases-9',
  'pin','note','map','term','replay','survey','consent','signup','streak-3','streak-7','streak-14','streak-30'
]);
for (const [mod, count] of Object.entries({da:12,bi:12,de:15,ml:15,ai:16,team:6})) {
  badgeCodes.add('module-'+mod);
  for (let i=1;i<=count;i++) badgeCodes.add('chapter-'+mod+'-'+String(i).padStart(2,'0'));
}
for (const path of ['analyst','product','bi','engineer','science','ai','manager']) badgeCodes.add('path-'+path);

export function awardKey(k) {
  return k==='streak-best' || k.startsWith('streak/') || k.startsWith('badge/');
}
const lengthOK = n => Number.isInteger(n) && n>0 && n<=36500;
const dayOK = n => Number.isInteger(n) && n>=20000 && n<=Math.floor(Date.now()/86400000)+1;
export function validAward(k,v) {
  if(k.startsWith('badge/'))return v===1 && badgeCodes.has(k.slice(6));
  if(!lengthOK(v))return false;
  return k==='streak-best' || (/^streak\/[0-9]{5}$/.test(k) && dayOK(Number(k.slice(7))));
}

// Runs are [last local calendar day, length]. Merge overlapping and adjacent runs
// before trimming, so an offline device can bridge two runs on another device.
export function studyRuns(...states) {
  const ranges=[];
  let best=0;
  for(const s of states) {
    if(!s)continue;
    if(lengthOK(s.best))best=Math.max(best,s.best);
    const add=(end,len)=>{
      if(dayOK(end) && lengthOK(len) && len<=end)ranges.push([end-len+1,end]);
    };
    add(s.last,s.chain);
    if(Array.isArray(s.previous))for(const r of s.previous)if(Array.isArray(r))add(r[0],r[1]);
  }
  const spans=[];
  for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){
    const last=spans.at(-1);
    if(last && a<=last[1]+1)last[1]=Math.max(last[1],b);
    else spans.push([a,b]);
  }
  const runs=spans.map(([a,b])=>{
    const len=b-a+1;
    best=Math.max(best,len);
    return [b,len];
  });
  const [last,chain]=runs.pop()||[0,0];
  return {last,chain,best,previous:runs.filter(([end])=>end>last-31)};
}

// Flat fields preserve the original scalar comparison and versioned writes.
export function mergeAwards(...sources) {
  const out={}, states=[];
  for(const src of sources){
    const s={best:src['streak-best'],previous:[]};
    for(const [k,v] of Object.entries(src)){
      if(!awardKey(k) || !validAward(k,v))continue;
      if(k.startsWith('badge/'))out[k]=1;
      else if(k.startsWith('streak/'))s.previous.push([Number(k.slice(7)),v]);
    }
    states.push(s);
  }
  const s=studyRuns(...states);
  if(s.best)out['streak-best']=s.best;
  for(const [day,len] of [...s.previous,[s.last,s.chain]])if(len)out['streak/'+day]=len;
  for(const n of [3,7,14,30])if(s.best>=n)out['badge/streak-'+n]=1;
  return out;
}
