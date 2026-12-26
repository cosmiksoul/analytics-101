// Helpers for the original TEAM simulations. All coordinates use a 360 × 300 viewBox.
window.TeamDesk = (() => {
  const ice='#f1f5ff', dim='#c1cee5', mint='#5de1c6', gold='#ffc37a', blue='#95baff', red='#ff98aa';
  const tx=(x,y,s,c=ice,n=15,a='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+n+'" text-anchor="'+a+'" fill="'+c+'">'+s+'</text>';
  const mid=(x,y,s,c,n)=>tx(x,y,s,c,n,'middle');
  const box=(x,y,w,h,fill='#1d304b',stroke='none',r=9)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
  const line=(x,y,a,b,c='#536888',d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+c+'" stroke-width="2" stroke-dasharray="'+d+'"/>';
  const dot=(x,y,c=mint,r=6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const map=(arr,fn)=>arr.map(fn).join('');
  function mount(el,api,steps,draw) {
    el.classList.add('td-stage');
    let last='';
    return {render(k,progress){
      const f=api.reduced()?1:Math.round(30*Math.min(progress*2.7,1))/30;
      if(last===k+'-'+f)return;
      last=k+'-'+f;
      el.innerHTML='<svg role="img" aria-label="'+steps[k].title+'" viewBox="0 0 360 300">'+
        draw({tx,mid,box,line,dot,map,ice,dim,mint,gold,blue,red},k,f)+'</svg>';
    }};
  }
  const opts=(arr)=>arr.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('');
  const choose=(label,arr)=>'<label>'+label+'<select><option value="">Выберите вариант</option>'+opts(arr)+'</select></label>';
  const check=(labels)=>labels.map((t,i)=>'<label class="td-row"><input type="checkbox" value="'+i+'">'+t+'</label>').join('');
  const bars=(rows)=>rows.map(([t,v,ratio])=>'<div class="td-metric"><span>'+t+'</span><b>'+v+'</b><i style="width:'+Math.min(100,ratio*100)+'%"></i></div>').join('');
  function run(root,init){
    root.classList.add('td-play');
    let summary='';
    const start=()=>{
      root.replaceChildren();
      function task(title,hint,markup,fn) {
        root.innerHTML='<div class="td-head"><h4>'+title+'</h4><button type="button" class="btn ghost small" data-reset>Сбросить</button></div><p class="hint">'+hint+'</p><div class="td-input">'+markup+'</div><div class="td-draw"></div><div class="td-answer" role="status"></div>';
        const input=root.querySelector('.td-input');
        const say=(answer,art='')=>{
          summary=title+'. '+answer;
          root.querySelector('.td-answer').textContent=answer;
          root.querySelector('.td-draw').innerHTML=art;
        };
        root.querySelector('[data-reset]').onclick=()=>{start();root.querySelector('[data-reset]').focus({preventScroll:true});};
        const fields=[...input.querySelectorAll('input,select,textarea')];
        function render(e){fn(fields,say,e,input);}
        input.oninput=render;
        input.onclick=e=>{if(e.target.closest('button')) render(e);};
        render();
      }
      init({task,choose,check,bars,opts});
    };
    start();
    return {describe:()=>summary};
  }
  return {mount,run};
})();
