// Из корня проекта после сборки выполните node tools/test_bi_pilot.cjs (нужен Playwright).
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const site=path.resolve(__dirname,'..','site'),qa=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bi-pilot-'));
const files=fs.readdirSync(site).filter(f=>/^bi-1-.*\.html$/.test(f)).sort();
assert.equal(files.length,3);
async function run(){
 const browser=await chromium.launch();
 const problems=[],logs=[];
 try {
 const test=async(file,i,w)=>{
    const ctx=await browser.newContext({viewport:{width:w,height: w>1000?960:800},reducedMotion:'reduce'});
    const p=await ctx.newPage();
    p.setDefaultTimeout(22000);
    await p.route('https://**',route=>route.abort());
    p.on('pageerror',err=>problems.push([file,w,err.message]));
    await p.goto(pathToFileURL(path.join(site,file)).href);
    if(w===390)await p.evaluate(()=>document.documentElement.dataset.theme='light');
    const base=await p.evaluate(()=>{
      let missing=[...document.querySelectorAll('.term')].filter(a=>!PAGE.glossary[a.dataset.g]).length;
      return [document.documentElement.scrollWidth,document.querySelectorAll('.sc-sg').length,document.querySelectorAll('.bi-lab .bi-work').length,document.querySelectorAll('.choice').length,missing,Array.from(document.querySelectorAll('.ref')).filter(x=>!document.getElementById(x.dataset.ref)).length,document.querySelectorAll('#mat a').length];
    });
    try{assert.deepEqual(base.slice(0,6),[w,8,2,15,0,0]);assert(base[6]>=6)}catch(e){problems.push([file,w,base]);await ctx.close();return}
    const screen=async(el,name)=>p.locator(el).screenshot({path:path.join(qa,i+'-'+w+'-'+name+'.png'),animations:'disabled'});
    for(let n=0;n<8;n++){
      const box=await p.evaluate(async n=>{
        document.querySelectorAll('.sc-sg')[n].click();await new Promise(r=>requestAnimationFrame(r));
        const stage=document.querySelector('.bi-sc svg');
        const rect=stage.getBoundingClientRect();
        const labels=[...stage.querySelectorAll('text')].filter(t=>t.getBoundingClientRect().right>rect.right+1||t.getBoundingClientRect().left<rect.left-1).map(t=>t.textContent);
        const overlap=[], nodes=[...stage.querySelectorAll('text')];
        for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
          const a=nodes[i].getBoundingClientRect(),b=nodes[j].getBoundingClientRect();
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1.5)overlap.push([nodes[i].textContent,nodes[j].textContent]);
        }
        let panel=document.querySelector('.sc-panel');
        return [labels,overlap,panel.scrollHeight-panel.clientHeight,stage.getAttribute('aria-label')];
      },n);
      if(!box[3].startsWith(await p.locator("#sc-title").innerText()))problems.push(["wrong step",i,n]);
      if(box[0].length||box[1].length||box[2]>1||!box[3])problems.push([file,w,n,box.slice(0,3)]);
      if(w===360&&[0,3,6].includes(n))await screen('.sc-stage','sc'+n);
      if(w===1440&&n===[0,3,6,2][i])await screen('#scene','scene');
    }
    const results=await p.evaluate(i=>{
      const errors=[],lab=document.querySelector('[data-w=lab]'),test=document.querySelector('[data-w=test]');
      const click=(box,k,v)=>box.querySelector('[data-k="'+k+'"][data-v="'+v+'"]').click();
      const reset=box=>box.querySelector('[data-reset]').click();
      const expect=(box,txt)=>{if(!box.innerText.replace(/[\s\u00a0]/g,'').includes(txt)) errors.push([txt,box.innerText.slice(-160)])};
      const checkBox=(box,lab)=>{if(box.scrollWidth>box.clientWidth+1)errors.push(['overflow',lab,box.scrollWidth,box.clientWidth]);};
      let c=0;
      if(i===1){
        for(let day of [6,7,8])for(let cut of [9,10,12]){
          click(lab,'day',day);click(lab,'cut',cut);
          const m=({9:[27240,16980,4900],10:[21520,16980,9360],12:[21520,16980,6500]})[cut][day-6];
          expect(lab,m+'₽');
          for(const el of lab.querySelectorAll('[data-k=id]')){click(lab,'id',el.dataset.v);expect(lab,'Вклад№'+el.dataset.v);checkBox(lab,'day');c++}
        }
        for(const sec of [-1,0,1]){click(test,'sec',sec);expect(test,(sec<0?21520:27240)+'₽');c++}
      }
      if(i===2||i===3){
        const signs=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
        const pc=x=>(x*100).toFixed(2).replace(/\.00$/,'').replace('.',',')+'%';
        for(const mode of [0,1])for(let set=0;set<8;set++)for(let j=0;j<3;j++){
          reset(lab);click(lab,'mode',mode);click(lab,i===2?'pair':'cut',i===2?j:[9,10,12][j]);
          for(const d of [6,7,8])if(!(set&(1<<(d-6))))click(lab,'days',d);
          if(set===0)expect(lab,i===2?'невыбраны':'неопределена');
          else{
            const r=[0,1,2].filter(n=>set&(1<<n));
            const sum=f=>r.reduce((v,k)=>v+f(k),0);
            if(i===2){
              const data=[[-5720,0,4460],[0,0,-2860],[-5720,0,1600]];
              expect(lab,signs(sum(k=>data[j][k]))+'₽');
            }else{
              const a=[[5,4,2],[4,4,3],[4,4,2]][j],b=[8,5,3];
              expect(lab,pc(sum(k=>a[k])/sum(k=>b[k])));expect(lab,pc(sum(k=>a[k]/b[k])/r.length));
            }
          }
          c++;checkBox(lab,'sets');
        }
        if(i===2)for(let mode of [0,1]){click(test,'mode',mode);expect(test,mode?'1,28':'заблуждение');c++}
        if(i===3)for(let d of [0,6,8]){click(test,'cancel',d);expect(test,d?'62,50%':'68,75%');expect(test,({0:'76,67%',6:'72,50%',8:'65,56%'})[d]);c++}
      }
      reset(lab);reset(test);checkBox(test,'test');
      for(const q of document.querySelectorAll('.check')){const k=q.dataset.q;const n=PAGE.questions[k].opts.findIndex(v=>v[1]);q.querySelectorAll('.choice')[n].click();if(!q.querySelector('.fb.ok'))errors.push([k,'quiz']);}
      document.querySelector('.bi-explain summary').click();
      if(document.documentElement.scrollWidth>innerWidth)errors.push(['scroll',document.documentElement.scrollWidth]);
      if(i===2)click(lab,'mode',1);
      return [c,errors.slice(0,5)];
    },i);
    if(results[1].length)problems.push([file,w,...results[1]]);
    if([390,1440].includes(w))await screen('[data-w=lab]','lab');
    logs.push([i,w,results[0]]);await ctx.close();
 };
 for(const w of [320,360,390,768,1440])await Promise.all(files.map((file,i)=>test(file,i+1,w)));
 console.log(JSON.stringify({logs,problems}).slice(0,2900));
 fs.writeFileSync(path.join(qa,'checks.json'),JSON.stringify({logs,problems},null,2));
 if(problems.length)process.exitCode=1;
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
