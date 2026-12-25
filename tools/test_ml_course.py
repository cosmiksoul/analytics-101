"""Уроки ML 02–15. Из корня после сборки python tools/test_ml_course.py.
Код из ZIP можно повторить с --python <путь к python с зависимостями>.
Для пилота с собственными виджетами предусмотрен tools/test_ml.py.
"""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = (320, 360, 390, 768, 1366)
CHECK = r"""async (width) => {
  const $ = s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const failures=[], labels=[], narrow=[], issues=[], steps=$$('.sc-sg'), lab=$('.ml-lab');
  const require=(ok,msg)=>{if(!ok)failures.push(msg)};
  const raf=()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
  const inspect=(svg,id)=>{
    if(!svg){failures.push(id+' no svg');return}
    const text=Array.from(svg.querySelectorAll('text'));
    const rects=text.map(t=>t.getBBox());
    const vb=svg.viewBox.baseVal;
    for(let i=0;i<text.length;i++){
      const r=rects[i], label=text[i].textContent;
      if(r.x < -1 || r.y < -1 || r.x+r.width>vb.width+1 || r.y+r.height>vb.height+1)labels.push([id,label]);
      if(text[i].hasAttribute('textLength') && label.length>3 && r.width/label.length<4.2)narrow.push([id,label]);
      for(let j=0;j<i;j++){
        const s=rects[j],dx=Math.min(r.x+r.width,s.x+s.width)-Math.max(r.x,s.x);
        const dy=Math.min(r.y+r.height,s.y+s.height)-Math.max(r.y,s.y);
        if(dx>2 && dy>3.5)issues.push([id,label,text[j].textContent]);
      }
    }
    require(!svg.innerHTML.match(/NaN|undefined|Infinity/),id+' invalid number');
  };
  const article=$('.article').cloneNode(true);
  article.querySelectorAll('pre,.code-hd,.out,.code-note,.sc-hud,.sc-foot,.sc-info,.sc-bar,.sc-nav,.sc-ask,.ask,button,.dl,.mat-all,.soon').forEach(x=>x.remove());
  const words=article.innerText.split(/\s+/).filter(Boolean).length;
  require(steps.length===8 && PAGE.scene.steps.length===8,'scene');
  require(document.documentElement.scrollWidth<=width,'start overflow');
  require($$('.check').length>=5,'quiz');
  require(/^≈\s*\d+\s+минут/.test($('.meta-row .pill').textContent),'minutes');
  require($$('.term').every(el=>PAGE.glossary[el.dataset.g]),'glossary');
  require($$('.ref').every(el=>document.getElementById(el.dataset.ref)),'reference');
  for(const [i,s] of steps.entries()){
    s.click();await raf();
    require($('#sc-title').textContent.trim()===PAGE.scene.steps[i].title.trim(),'step '+i);
    const svg=$('#sc-html svg');
    if(width===320)inspect(svg,'scene'+(i+1));
    const stage=$('#sc-stage').getBoundingClientRect(),end=$('.sc-foot').getBoundingClientRect().top;
    require($$('#sc-html text').every(t=>{
      const r=t.getBoundingClientRect();
      return r.left>=stage.left-1 && r.right<=stage.right+1 && r.top>=stage.top-1 && r.bottom<=end+1;
    }),'frame overflow '+i);
    require(document.documentElement.scrollWidth<=width,'overflow '+i);
  }
  if(width===320 || width===1366){
    $('#sc-fs').click();await raf();
    require($('#sc-close').getBoundingClientRect().width>0,'expand');
    $('#sc-close').click();await raf();
    for(const block of $$('.check')){
      const q=PAGE.questions[block.dataset.q],correct=q.opts.findIndex(o=>o[1]);
      const choice=width===1366?correct:(correct+1)%q.opts.length;
      const btn=block.querySelectorAll('.choice')[choice];btn.click();
      require(btn.classList.contains(choice===correct?'right':'wrong')&&
              block.querySelector('.fb')?.textContent.trim().length>0,'quiz '+block.dataset.q);
    }
    const answer=$('.ml-explain');answer.querySelector('summary').click();
    require(answer.open&&answer.querySelector('pre').textContent.trim(),'solution');
  }
  if (PAGE.id==='ml-15-2'){
    const vote=$('[data-ml-vote]'),reveal=vote.querySelector('button'),verdict=vote.querySelector('[data-ml-verdict]');
    for(const input of vote.querySelectorAll('input')){
      require(reveal.disabled && verdict.hidden, 'early answer');
      input.click();reveal.click();
      require(!verdict.hidden && input.disabled && verdict.innerText.includes(input.value),'commit choice');
      require(document.documentElement.scrollWidth<=width,'choice overflow');
      reveal.click();
    }
  }
  const axes=$$('.ml-lab [data-axis]'),result=()=>$('.ml-lab .outcome').textContent;
  const first=result(),pin=$('.ml-lab [data-pin]'),saved=$('.ml-lab .ml-saved');
  const choices=axes.map(a=>a.querySelector('input')?Number(a.querySelector('input').max)+1:a.querySelectorAll('[data-value]').length);
  require(axes.length>0&&choices.every(n=>n>1),'controls');
  pin.click();
  const original=saved.innerHTML;
  require(!saved.hidden && original.length>0,'pin');
  const count=choices.reduce((a,b)=>a*b,1), unique=new Set();
  for(let id=0;id<count;id++){
    if(width!==320 && width!==1366 && id>0 && id<count-1)continue;
    let pos=id;
    for(let j=axes.length-1;j>=0;j--){
      const v=pos%choices[j]; pos=Math.floor(pos/choices[j]);
      const range=axes[j].querySelector('input');
      if(range){range.value=v;range.dispatchEvent(new Event('input',{bubbles:true}))}
      else axes[j].querySelector('[data-value="'+v+'"]').click();
    }
    const svg=$('.ml-lab .ml-study svg');
    if(width===320)inspect(svg,'lab'+id);
    unique.add(result()+svg.innerHTML);
    require(result().trim().length>0 && !/undefined|NaN/.test(result()),'result '+id);
    require(document.documentElement.scrollWidth<=width,'lab overflow '+id);
  }
  require(saved.innerHTML===original,'pin changed');
  if(width===320)require(unique.size>1,'unchanged');
  $('.ml-lab [data-reset]').click();
  require(saved.hidden&&result()===first,'reset');
  require(document.documentElement.scrollWidth<=width,'end overflow');
  return {words,questions:$$('.check').length,count,unique:unique.size,failures,labels,
          narrow:narrow.slice(0,8),issues:issues.slice(0,8),output:PAGE.code.demo.out};
}"""

def check_zip(item):
    path,entry,python=item
    file=path.parent/'materials'/(path.stem+'.zip')
    with ZipFile(file) as z:
        assert z.testzip() is None, file
        names=[Path(n) for n in z.namelist()]
        assert all(len(n.parts)==2 and n.parts[0]==path.stem for n in names)
        assert {'practice.md','example.py','answer.md','solution.py',path.stem+'.md'}<={n.name for n in names}
        if not python:
            return
        with tempfile.TemporaryDirectory() as d:
            z.extractall(d)
            ans=z.read(path.stem+'/answer.md').decode().split('```text\n')[-1].split('\n```')[0]
            for script,expected in [('example.py',entry['output']),('solution.py',ans)]:
                env=dict(os.environ,PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',
                         OPENBLAS_NUM_THREADS='1',NUMEXPR_NUM_THREADS='1',OMP_NUM_THREADS='1',MKL_NUM_THREADS='1')
                cp=subprocess.run([python,script],cwd=Path(d)/path.stem,env=env,
                                  capture_output=True,encoding='utf-8',timeout=200)
                assert cp.returncode==0,(file,script,cp.stderr)
                assert cp.stdout.strip()==expected.strip(),(file,script,cp.stdout,expected)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--python')
    parser.add_argument('--standalone',action='store_true',help='Промежуточный прогон отдельных страниц')
    parser.add_argument('--report',type=Path)
    parser.add_argument('--widths',type=int,nargs='+',default=WIDTHS)
    parser.add_argument('--filter',default='.')
    args=parser.parse_args()
    base=ROOT/'dist/standalone' if args.standalone else ROOT/'site'
    paths=sorted(p for p in base.glob('ml-*-*-*.html') if not p.stem.startswith('ml-1-') and re.search(args.filter,p.name))
    if args.filter=='.' and not args.standalone:
        assert len(paths)==61,len(paths)
    assert paths
    if not args.standalone:
        cfg=json.loads((ROOT/'engine/course.json').read_text('utf8'))
        topics=next(b['topics'] for b in cfg['blocks'] if b['key']=='ml')
        pages=[p for t in topics for p in t['pages']]
        assert len(topics)==15 and len(pages)==64
        assert sum(bool(p.get('optional')) for p in pages)==19
        assert all(isinstance(p['minutes'],int) and 5<=p['minutes']<=80 for p in pages)
        assert all((base/(p['file']+'.html')).is_file() for p in pages)
    report={}
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for w in args.widths:
            page=browser.new_page(viewport=dict(width=w,height=850),reduced_motion='reduce',
                                  color_scheme='dark' if w in (320,390) else 'light')
            page.route('https://**/*',lambda r:r.abort())
            page.set_default_timeout(10000)
            page.on('pageerror',lambda e:errors.append((w,page.url,str(e))))
            for path in paths:
                try:
                    page.goto(path.as_uri(),wait_until='domcontentloaded')
                    page.wait_for_selector('#sc-html svg')
                    row=page.evaluate(CHECK,w)
                    if row['failures'] or row['labels']:
                        errors.append((w,path.stem,row['failures'][:5],row['labels'][:4]))
                    if path.stem not in report or w==320:
                        report[path.stem]=row
                except Exception as e:
                    errors.append((w,path.name,str(e)[:320]))
            page.close()
            print(w,len(report),'стр., ошибок',len(errors),flush=True)
            if args.report:
                args.report.write_text(json.dumps(dict(pages=report,errors=errors),ensure_ascii=False,indent=2),'utf8')
        browser.close()
    if not args.standalone:
        with concurrent.futures.ThreadPoolExecutor(3) as pool:
            list(pool.map(check_zip,[(p,report[p.stem],args.python) for p in paths]))
    print('Вопросов',sum(x['questions'] for x in report.values()),'состояний',sum(x['count'] for x in report.values()))
    print('Проверить подписи',sum(bool(x['issues'] or x['narrow']) for x in report.values()))
    assert not errors,errors[:8]

if __name__=='__main__':
    main()
