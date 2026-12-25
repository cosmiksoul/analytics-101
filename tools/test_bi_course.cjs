// Из корня проекта после сборки выполните node tools/test_bi_course.cjs (нужен Playwright).
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const site=path.resolve(__dirname,'..','site'),qa=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bi-course-'));
const args=process.argv.slice(2),sample=args.includes('sample');
const files=fs.readdirSync(site).filter(f=>/^bi-(?!1-)\d+-\d-.*\.html$/.test(f)&&(!args.length||sample||args.some(a=>f.startsWith('bi-'+a+'-')))).sort();
if(!args.length&&files.length!==44)throw Error('missing lessons '+files.length);
const errors=[],warnings=[],stats=[];
async function run(){
 const browser=await chromium.launch();
 try {
  async function test(file,w){
    const id=file.split('-').slice(0,3).join('-');
    const page=await browser.newPage({viewport:{width:w,height:w>1200?1024:796},reducedMotion:'reduce'});
    try{
     page.setDefaultTimeout(22000);
     await page.route('https://**',route=>route.abort());
     page.on('pageerror',err=>errors.push([id,w,'page',err.message]));
     await page.goto(pathToFileURL(path.join(site,file)).href);
     const {fault,notes,states,questions,svgCount}=await page.evaluate(async w=>{
       if(w===390||w===768) document.documentElement.dataset.theme='light';
       const fault=[],notes=[],states=[],all=(s,o=document)=>[...o.querySelectorAll(s)],one=(s,o=document)=>o.querySelector(s);
       if(all('.sc-sg').length!==8||all('.term').some(a=>!PAGE.glossary[a.dataset.g])||all('.ref').some(a=>!document.getElementById(a.dataset.ref))||all('#mat a').length<6||all('.bvc').length!==2)fault.push(['structure',all('.sc-sg').length,all('.bvc').length,all('#mat a').length]);
       const known=new Set();let svgCount=0;
       function chart(svg,key) {
         if(!svg||!svg.getAttribute('aria-label')||svg.getBoundingClientRect().width<120){fault.push(['empty',key]);return}
         if(known.has(svg.outerHTML))return;
         known.add(svg.outerHTML);svgCount++;
         if(/NaN|undefined|Infinity/.test(svg.outerHTML))fault.push([key,'bad number']);
         const nodes=all('text',svg).map(t=>[t.textContent,t.getBBox()]);
         for(let i=0;i<nodes.length;i++){
           const [s,r]=nodes[i];
           if(r.x<-.8||r.x+r.width>401||r.y<-.8||r.y+r.height>341)fault.push([key,'cropped',s]);
           if(r.width/s.length<4.2&&s.length>7)notes.push([key,'small',s]);
           for(let j=0;j<i;j++){
             const [a,t]=nodes[j],dx=Math.min(r.x+r.width,t.x+t.width)-Math.max(r.x,t.x),dy=Math.min(r.y+r.height,t.y+t.height)-Math.max(r.y,t.y);
             if(dx>2&&dy>2.2)fault.push([key,'overlap',s,a,Math.round(dx),Math.round(dy)]);
           }
         }
       }
       const seen=new Set();
       for(const [i,b] of all('.sc-sg').entries()){
         b.click(); await new Promise(r=>requestAnimationFrame(r)); const svg=one('.bvc-scene svg');
         chart(svg,'s'+i);
         seen.add(svg?.getAttribute('aria-label')); if(!svg?.textContent)fault.push(['step',i]);
         const panel=one('.sc-panel');if(panel.scrollHeight-panel.clientHeight>2)fault.push(['story height',i,panel.scrollHeight-panel.clientHeight]);
       }
       if(seen.size<6)fault.push(['scene not changing',seen.size]);
       if([360,1440].includes(w)){
         const fs=one('#sc-fs');fs.click();await new Promise(r=>requestAnimationFrame(r));
         if(fs.getAttribute('aria-label')!=='Свернуть'||one('.sc-stage').clientHeight<200)fault.push(['fullscreen']);
         fs.click();await new Promise(r=>requestAnimationFrame(r));if(fs.getAttribute('aria-label')!=='На весь экран')fault.push(['close fullscreen']);
       }
       for(const box of all('.bvc')){
         const name=box.dataset.w,group=all('.bvc-row',box).map(r=>all('.bvc-choice',r)),n=group.reduce((a,b)=>a*b.length,1);
         const read=()=>Number(box.dataset.current);
         states.push(n);
         for(let i=0;i<n;i++){
           if(![320,1440].includes(w)&&i!==0&&i!==n-1)continue;
           let left=i;
           for(let k=group.length-1;k>=0;k--){
             const b=group[k][left%group[k].length];left=Math.floor(left/group[k].length);
             if(b.getAttribute('aria-pressed')!=='true')b.click();
           }
           if(read()!==i||all('button.bvc-choice[aria-pressed=true]',box).length!==group.length||!one('.bvc-meta p',box).textContent.trim())fault.push([name,i,'state']);
           chart(one('.bvc-figure svg',box),name+i);
           const detail=one('.bvc-detail',box);detail.open=!detail.hidden;
           if(!detail.hidden&&!one('table',detail))fault.push([name,i,'data']);
           if(document.documentElement.scrollWidth>innerWidth)fault.push([name,i,'overflow',document.documentElement.scrollWidth]);
         }
         one('.bvc-pin',box).click();group[0][0].click();
         if(read()===n-1||!one('.bvc-saved svg',box))fault.push([name,'save']);
         one('[data-restore]',box).click();if(read()!==n-1)fault.push([name,'restore']);
         one('[data-reset]',box).click();if(read()!==0)fault.push([name,'reset']);
       }
       const checks=all('.check');
       for(const q of checks){
         const k=q.dataset.q,n=PAGE.questions[k].opts.findIndex(v=>v[1]);
         const buttons=all('.choice',q),wrong=w===390;
         buttons[wrong?(n+1)%buttons.length:n].click();if(!one(wrong?'.fb.no':'.fb.ok',q)||!one('.fb p',q).textContent.includes(PAGE.questions[k].why))fault.push([k,'quiz']);
       }
       if(checks.length!==Object.keys(PAGE.questions).length)fault.push(['count quiz']);
       one('.bi-explain summary').click();
       if(document.documentElement.scrollWidth>innerWidth)fault.push(['overflow',document.documentElement.scrollWidth]);
       return {fault,notes,states,questions:checks.length,svgCount};
     },w);
     stats.push({id,w,states,questions,svgCount});
     if(fault.length)errors.push([id,w,...fault.slice(0,12)]);
     if(notes.length)warnings.push([id,w,...notes.slice(0,12)]);
     if((w===360&&['bi-4-4','bi-12-3'].includes(id))||w===1440&&['bi-3-3','bi-5-3','bi-11-3','bi-12-2'].includes(id)){
      const screen=async(el,name)=>page.locator(el).screenshot({path:path.join(qa,id+'-'+w+'-'+name+'.png'),animations:'disabled'});
      await page.evaluate(()=>document.querySelector('.sc-sg').click());
      await screen(w===360?'.sc-stage':'#scene','scene');await screen('[data-w=lab]','lab');
      if(await page.locator('[data-w=project]').count())await screen('[data-w=project]','project');
     }
    }catch(e){errors.push([id,w,e.message.substring(0,350)])}
    finally{await page.close()}
  }
  for(const w of (sample?[320,360,1440]:[320,360,390,768,1440])){
    let index=0;
    async function loop(){while(index<files.length)await test(files[index++],w)}
    await Promise.all(Array.from({length:4},loop));
    console.log(w,stats.length,errors.length,warnings.length);
    fs.writeFileSync(path.join(qa,'batch-'+(sample?'sample':args.join('-')||'all')+'.json'),JSON.stringify({stats,errors,warnings},null,1));
  }
  console.log(JSON.stringify(errors.slice(0,3)).slice(0,1100));
  if(errors.length)process.exitCode=1;
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
