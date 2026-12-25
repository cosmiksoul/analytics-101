// Проверка новых глав в Chromium. Соберите сайт, затем запустите node tools/test_ai_module.js.
// Для проверки промежуточной сборки используйте --draft. Первая глава проверяется через test_ai.js.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const draft=process.argv.includes('--draft');
const base=path.resolve(__dirname,draft?'../dist/standalone':'../site');
const block=require('../engine/course.json').blocks.find(b=>b.key==='ai');
const lessons=block.topics.slice(1).flatMap(t=>t.pages).filter(p=>p.file);
const pick=process.argv.slice(2).filter(a=>/^\d+[.]\d+$/.test(a));
async function run(browser,entry,width){
  const errors=[];
  const ctx=await browser.newContext({viewport:{width,height:890},offline:true,reducedMotion:'reduce'});
  const pg=await ctx.newPage();
  pg.setDefaultTimeout(16000);
  pg.on('pageerror',err=>errors.push(err.message));
  try{
    await pg.goto(pathToFileURL(path.join(base,entry.file+'.html')).href,{waitUntil:'domcontentloaded'});
    await pg.locator('.ai-scene text').first().waitFor({state:'attached'});
    const summary=await pg.evaluate(async ({width,draft})=>{
      const all=(sel,at=document)=>[...at.querySelectorAll(sel)];
      const page=window.PAGE;
      const err=[];
      const check=(test,msg)=>{if(!test&&err.length<10)err.push(msg)};
      const checkSvg=(svg,loc)=>{
        const bad=all('text',svg).filter(s=>{const r=s.getBBox();return r.x< -1||r.y< -1||r.x+r.width>373||r.y+r.height>325||!Number.isFinite(r.width)});
        check(!bad.length,loc+' '+bad.map(t=>t.textContent).join(' / '));
        check(!/NaN|undefined|Infinity/.test(svg.innerHTML),loc+' non-finite');
      };
      if(width===360||width===1024)document.documentElement.dataset.theme='light';
      const steps=all('.sc-sg'),qs=all('.check'),widgets=all('.ai-lab');
      check(steps.length===8 && widgets.length===2 && qs.length>=5,'components');
      check(all('.term').every(el=>!/[а-яёa-z0-9]$/i.test(el.previousSibling?.textContent||'') && !/^[а-яёa-z0-9]/i.test(el.nextSibling?.textContent||'')),'term boundary');
      check(all('.term').length===Object.keys(page.glossary).length,'glossary');
      check(all('.ref').every(a=>document.getElementById(a.dataset.ref)),'references');
      if(!draft)check(all('.matlist [download]').length>=6,'downloads');
      const raf=()=>new Promise(r=>requestAnimationFrame(r));
      for(let i=0;i<steps.length;i++){
        steps[i].click();
        await raf();await raf();
        check(steps[i].classList.contains('now'),'step '+i);
        checkSvg(document.querySelector('.ai-scene'),'scene '+i);
        check(document.documentElement.scrollWidth<=width+1,'page overflow '+i);
      }
      document.querySelector('#sc-fs').click();await raf();check(!!document.querySelector('.scene.fs'),'fullscreen');
      document.querySelector('#sc-close').click();
      let count=0;
      for(const w of widgets){
        const hidden=all('.ai-controls input',w);
        const snapshot=()=>w.querySelector('.ai-result').textContent+' '+w.querySelector('.ai-msg').textContent;
        const initial=snapshot(),states=new Set();
        const controls=all('.ai-controls > *',w).map(group=>{
          const el=group.querySelector('input');
          if(el)return Array.from({length:1+ +el.max- +el.min},(_,v)=>()=>{el.value=String(v+ +el.min);el.dispatchEvent(new Event('input',{bubbles:true}))});
          return all('button',group).map(btn=>()=>btn.click());
        });
        function test(i){
          if(i<controls.length){
            const opts=controls[i];
            for(const cmd of width===320||width===1366?opts:[opts[0],opts[opts.length-1]]){cmd();test(i+1)}
            return;
          }
          count++;
          const m=snapshot();
          check(!!w.querySelector('.ai-msg').textContent && !/undefined|NaN|Infinity/.test(m),m.slice(-130));
          states.add(m);
          checkSvg(w.querySelector('svg'),w.dataset.w);
          check(w.scrollWidth<=w.clientWidth+1&&document.documentElement.scrollWidth<=width+1,w.dataset.w+' overflow');
          check(all('.ai-row',w).every(el=>all('button[aria-pressed=true]',el).length===1),'selection');
        }
        test(0);
        if(width===320||width===1366)check(states.size>1,'invariant widget');
        w.querySelector('[data-reset]').click();
        check(snapshot()===initial,'reset');
        check(hidden.every(el=>el.value===el.min),'reset value');
      }
      for(const [i,Q] of Object.values(page.questions).entries()){
        const opts=all('.choice',qs[i]);
        check(Q.opts.filter(o=>o[1]).length===1&&Q.why.length>=10,'question '+i);
        opts[Q.opts.findIndex(o=>o[1])].click();
      }
      check(all('.fb.ok').length===qs.length,'quiz');
      document.querySelector('.ai-explain summary').click();
      check(document.documentElement.scrollWidth<=width+1,'solution overflow');
      return {err,count,questions:qs.length};
    },{width,draft});
    assert.deepEqual(errors.concat(summary.err),[]);
    return summary;
  }finally{await ctx.close()}
}
(async()=>{
  if(!draft)assert.equal(lessons.length,61);
  const runs=lessons.filter(e=>!pick.length||pick.includes(e.num)).flatMap(e=>(draft?[320,1366]:[320,360,768,1024,1366]).map(w=>[e,w]));
  const browser=await chromium.launch();
  let passed=0,states=0,questions=0;
  try{
    async function worker(){
      while(runs.length){
        const [p,w]=runs.shift();
        try{const r=await run(browser,p,w);passed++;if(w===320){states+=r.count;questions+=r.questions;console.log('OK',p.num,r.count,'states',r.questions,'questions')}}
        catch(e){process.exitCode=1;console.error('FAIL',p.num,w,String(e).slice(0,600))}
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    console.log({passed,states,questions});
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
