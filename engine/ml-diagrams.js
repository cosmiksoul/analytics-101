/* Небольшие воспроизводимые опыты. В HTML включены данные всех комбинаций. */
window.MLGraphics = (() => {
  const tones=['#66e2ce','#ffbd76','#b4a3ff','#ff8eb6','#8acbff'];
  const ink='#eef4ff', muted='#b5c5dc', guide='#33445d', neutral='#203149';
  const color=n=>tones[+n]||guide;
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function fmt(v,places=3) {
    if(typeof v!=='number') return String(v??'');
    if(v===0)return '0';
    if(Math.abs(v)<10**-places||Math.abs(v)>999999)return v.toExponential(1).replace('.',',');
    return String(+v.toFixed(places)).replace('.',',');
  }
  const cv=document.createElement('canvas').getContext('2d');
  function width(s,f=15,b=500){
    cv.font=b+' '+f+'px "Segoe UI", Arial, sans-serif';
    return cv.measureText?.(String(s))?.width||String(s).length*f*.57;
  }
  function text(x,y,s,c=ink,f=15,anchor='start',lim=340,b=500){
    const w=width(s,f,b);
    const shrink=w>lim*.93?' textLength="'+lim*.93+'" lengthAdjust="spacingAndGlyphs"':'';
    return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" style="fill:'+c+';font-size:'+f+'px;font-weight:'+b+'"'+shrink+'>'+esc(s)+'</text>';
  }
  function wrap(s,y,fs=18,c=ink,weight=600){
    const t=String(s).trim(),words=t.split(/\s+/);
    if(width(t,fs,weight)<320||words.length<2)return text(185,y,t,c,fs,'middle',344,weight);
    let at=1,diff=1e6;
    for(let i=1;i<words.length;i++){
      const d=Math.abs(width(words.slice(0,i).join(' '),fs)-width(words.slice(i).join(' '),fs));
      if(d<diff){diff=d;at=i}
    }
    return text(185,y-12,words.slice(0,at).join(' '),c,fs,'middle',344,weight)+text(185,y+12,words.slice(at).join(' '),c,fs,'middle',344,weight);
  }
  const box=(x,y,w,h,fill=neutral,r=5,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" rx="'+r+'" fill="'+fill+'" '+attrs+'/>';
  const stroke=(x,y,X,Y,c=guide,w=1,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" stroke-linecap="round"/>';
  const dot=(x,y,r,c,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+extra+'/>';
  const tips=(s,inner)=>'<g><title>'+esc(s)+'</title>'+inner+'</g>';
  const scale=(data,l,r)=>{
    let a=Math.min(...data),b=Math.max(...data); if(a===b){a-=1;b+=1}
    return v=>l+(v-a)*(r-l)/(b-a);
  };
  function bars(A,k) {
    const two=A.some(row=>row[2]!=null),vals=A.flatMap(d=>d.slice(1,3)).filter(v=>v!=null).map(Number);
    const dy=Math.min(68,251/A.length),slot=70+(251-A.length*dy)/2,h=Math.min(18,dy/(two?3.2:2.6));
    const label=Math.max(59,Math.min(119,Math.max(...A.map(v=>width(v[0])))+7));
    const w=Math.min(76,Math.max(26,...vals.map(v=>width(fmt(v),15,600)))+6);
    const x=scale([0, ...vals],label+14,355-w);
    let s=stroke(x(0),slot-1,x(0),slot+dy*A.length,guide,1.8);
    A.forEach((v,i)=>{
      const y=slot+(i+.5)*dy;
      s+=text(7,y+5,v[0],muted,15,'start',label,550);
      v.slice(1,3).forEach((value,j)=>{
        if(value==null)return;
        const cy=y+(two?(j?1:-1)*dy*.205:0),p=x(0)+(x(value)-x(0))*k,c=color(two?j:(value<0?1:0));
        s+=stroke(label+14,cy,355-w,cy,neutral,h*.73);
        s+=tips(v[0]+' · '+fmt(value),box(Math.min(x(0),p),cy-h/2,Math.max(Math.abs(p-x(0)),1.4),h,c,Math.min(5,h/2))+text(362,cy+4.8,fmt(value),c,15,'end',w,650));
      });
    });
    return s;
  }
  function curve(A,k) {
    const values=A.flatMap(row=>row.slice(1,3)).filter(d=>d!=null).map(Number);
    let low=Math.min(...values),high=Math.max(...values);
    if(low===high){low-=1;high+=1}
    const y=scale([low,high],286,83),x=i=>A.length<2?198:65+i*285/(A.length-1);
    let s='';
    for(let i=0;i<5;i++){
      const t=low+i*(high-low)/4;
      s+=stroke(59,y(t),354,y(t),guide,1,'4 5')+text(51,y(t)+5,fmt(t),muted,14,'end',47);
    }
    const show=Math.max(1,Math.ceil(A.length/6));
    A.forEach((row,i)=>{
      if((i%show===0&&A.length-i>show*.65)||i===A.length-1) s+=text(x(i),311,row[0],muted,14,'middle',i===A.length-1?35:44);
    });
    for(const j of [1,2]){
      const points=A.map((row,i)=>row[j]==null?null:[x(i),y(+row[j]),row]).filter(Boolean);
      points.forEach(([px,py,row],i)=>{
        const c=color(j-1),q=Math.min(1,Math.max(0,k*(points.length-.5)-i+1));
        if(i&&q>0){
          const [sx,sy]=points[i-1];
          s+=stroke(sx,sy,sx+(px-sx)*q,sy+(py-sy)*q,c,2.8,j===2?'5 4':'');
        }
        if(q>0)s+=tips(row[0]+' · '+fmt(row[j]),dot(px,py,4.7*q,c,'stroke="#101826" stroke-width="1.5"'));
      });
    }
    return s;
  }
  function plot(A,k,paths) {
    const xs=A.map(r=>+r[0]),ys=A.map(r=>+r[1]);
    for(const [x,y,X,Y] of paths||[]){xs.push(+x,+X);ys.push(+y,+Y)}
    // Одинаковая длина единицы на обеих осях при сравнении расстояний.
    if(/^ml-7-[124]$/.test(window.PAGE?.id)){
      const rangeU=Math.max(...xs)-Math.min(...xs),rangeV=Math.max(...ys)-Math.min(...ys);
      const unit=Math.max(rangeU/273,rangeV/194,1e-10);
      const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
      xs.push(cx-unit*273/2,cx+unit*273/2);ys.push(cy-unit*194/2,cy+unit*194/2);
    }
    const x=scale(xs,62,335),y=scale(ys,284,90);
    const zx=Math.min(...xs),zy=Math.min(...ys),dx=Math.max(...xs)-zx,dy=Math.max(...ys)-zy;
    let s='';
    for(let j=0;j<=4;j++){
      const vx=zx+dx*j/4,vy=zy+dy*j/4;
      if(dx||!j)s+=stroke(x(vx),78,x(vx),295,guide,1,'2 5')+text(x(vx),315,fmt(vx),muted,14,'middle',54);
      if(dy||!j)s+=stroke(56,y(vy),350,y(vy),guide,1,'2 5')+text(51,y(vy)+5,fmt(vy),muted,14,'end',42);
    }
    for(const [xx,yy,X,Y,c] of paths||[])s+=stroke(x(xx),y(yy),x(xx)+k*(x(X)-x(xx)),y(yy)+k*(y(Y)-y(yy)),color(c??1),2.3);
    const labels=[], occupied=[];
    const points=A.map(a=>[x(a[0]),y(a[1])]);
    function place(cx,cy,t){
      const half=Math.min(34,width(t,13,600)/2)+3;
      let best,score=Infinity;
      for(let radius=17;radius<116;radius+=10){
        for(const deg of [-90,90,0,180,-45,-135,45,135,-70,-110,70,110]){
          const a=deg*Math.PI/180,tx=cx+(radius+half*.7)*Math.cos(a),ty=cy+radius*Math.sin(a);
          if(tx-half<54||tx+half>365||ty<77||ty>293)continue;
          const blocked=occupied.some(([x,y,r])=>Math.abs(tx-x)<r+half&&Math.abs(ty-y)<20);
          const covers=points.some(([x,y])=>Math.abs(tx-x)<half+5&&Math.abs(ty-y)<13);
          const penalty=radius+(blocked?1000:0)+(covers?120:0);
          if(penalty<score){score=penalty;best=[tx,ty,half]}
          if(score===radius)break;
        }
        if(score===radius)break;
      }
      occupied.push(best);
      return best;
    }
    A.forEach(([u,v,c,t],i)=>{
      const cx=x(u),cy=y(v),r=(A.length>25?4.1:6.5)*Math.min(1,k*2-i/A.length+.1);
      const mark=dot(cx,cy,Math.max(0,r),color(c??0),'stroke="#0c1220" stroke-width="1.3"');
      s+=tips((t?t+' · ':'')+fmt(u)+' / '+fmt(v),mark);
      if(t!==undefined&&t!==''){
        const [tx,py]=place(cx,cy,t),ty=py+4.5;
        if(Math.hypot(tx-cx,py-cy)>21)s+=stroke(cx,cy,tx,py,muted,1,'2 2');
        labels.push('<g style="paint-order:stroke;stroke:#0c1220;stroke-width:3">'+text(tx,ty,t,ink,13,'middle',67,600)+'</g>');
      }
    });
    return s+labels.join('');
  }
  function heat(A,k) {
    const rows=A.length-1,cols=A[0].length-1,left=Math.min(102,Math.max(51,...A.map(r=>width(r[0],14)+14))),
          w=(362-left)/cols,h=Math.min(65,216/rows),t=108+(216-rows*h)/2;
    const values=A.slice(1).flatMap(r=>r.slice(1)).map(Number).filter(Number.isFinite),mx=Math.max(...values.map(Math.abs),1e-8);
    let s='';
    A.forEach((row,i)=>row.forEach((value,j)=>{
      const x=left+(j-1)*w,y=t+(i-1)*h;
      if(i===0){s+=text(j?x+w/2:left/2,t-16,value,muted,14,'middle',(j?w:left)-5,550);return}
      if(!j){s+=text(left-9,y+h/2+5,value,muted,14,'end',left-13,550);return}
      const frac=Number.isFinite(+value)?Math.abs(+value)/mx:0;
      const tint=value<0?tones[1]:tones[0];
      s+=tips(A[i][0]+' · '+A[0][j]+' · '+fmt(value),box(x+1.5,y+1.5,w-3,h-3)+box(x+1.5,y+1.5,w-3,h-3,tint,5,'opacity="'+(frac*k*.68)+'"')+text(x+w/2,y+h/2+5.5,fmt(value),frac*k>.65?'#07161a':ink,Math.min(18,h*.5),'middle',w-8,650));
    }));
    return s;
  }
  function flow(data,k) {
    const [nodes,edges]=data;
    let levels=nodes.map(()=>0);
    for(let i=0;i<nodes.length;i++)for(const [a,b] of edges)if(a<b)levels[b]=Math.max(levels[b],levels[a]+1);
    if(Math.max(...levels)>3||Math.max(...levels.map(l=>levels.filter(x=>x===l).length))>3){
      levels=nodes.map((_,i)=>Math.floor(i/2));
    }
    const depth=1+Math.max(...levels),points=levels.map((l,i)=>{
      const same=levels.filter(x=>x===l).length,idx=levels.slice(0,i).filter(x=>x===l).length;
      return [(idx+.5)*362/same+4,72+(l+.5)*248/depth,Math.min(143,362/same-24)];
    });
    let s='';
    for(const [a,b] of edges){
      const [x,y,r]=points[a],[X,Y,R]=points[b];
      const same=Y===y, dx=same?Math.sign(X-x):0,dy=Math.sign(Y-y);
      const src=x+r*dx/2,dst=X-R*dx/2,u=y+dy*20,v=Y-dy*20,mid=(v+u)/2;
      const path='M'+src+','+u+' C'+src+','+mid+' '+dst+','+mid+' '+dst+','+v;
      s+='<path d="'+path+'" fill="none" stroke="#7993b9" stroke-width="2.4" pathLength="100" stroke-dasharray="'+(100*k)+' 101"/>';
      if(k>.85)s+='<path fill="#7993b9" d="M'+dst+','+v+'l'+(-7*dx+5*dy)+' '+(-7*dy+5*dx)+' l'+(-10*dy)+' '+(-10*dx)+'Z"/>';
    }
    nodes.forEach(([label,c],i)=>{
      const [x,y,w]=points[i],h=40,col=color(c??0);
      s+=box(x-w/2,y-h/2,w,h,'#142335',10,'stroke="'+col+'" stroke-width="1.8"')+text(x,y+5,label,c<0?muted:col,15,'middle',w-10,600);
    });
    return s;
  }
  function timeline(A,k){
    const h=Math.min(72,249/A.length),t=196-(A.length-1)*h/2;
    let s=stroke(109,t,109,t+(A.length-1)*h,guide,3)+stroke(109,t,109,t+(A.length-1)*h*k,tones[0],2);
    A.forEach(([time,label,c],i)=>{
      const y=t+i*h,C=color(c??0);
      s+=text(85,y+5,time,muted,15,'end',81,550)+dot(109,y,11,'#172539')+dot(109,y,6,C)+text(131,y+5,label,c===-1?muted:ink,16,'start',225,550);
    });
    return s;
  }
  function strip(A,k){
    const dy=Math.min(66,244/A.length),t=196-(A.length-1)*dy/2,w=Math.min(113,Math.max(65,...A.map(d=>width(d[0])+15)));
    let s='';
    const dx=(360-w)/Math.max(...A.map(d=>d[1].length)),h=Math.min(34,dy*.68);
    A.forEach(([name,seq],i)=>{
      const y=t+dy*i;
      s+=text(6,y+5,name,ink,15,'start',w-13);
      seq.forEach((c,j)=>{
        const block=box(w+j*dx,y-h/2,Math.max(dx-2.4,1),h,color(c),Math.min(5,dx/5),'opacity="'+(.18+.82*Math.min(1,Math.max(0,k*2-j/seq.length)))+'"');
        s+=tips(name+' · '+(j+1),block);
      });
    });
    return s;
  }
  const graphs={bars,line:curve,plot,grid:heat,flow,timeline,strip};
  function render(diagram,k=1) {
    const [kind,title,rows,foot,extra]=diagram;
    const data=rows.flat(2).map(x=>fmt(x)).join(', ');
    return '<svg class="ml-chart" viewBox="0 0 370 388" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(title+'. '+foot)+'"><title>'+esc(title)+'</title><desc>'+esc(data)+'</desc>'+
      wrap(title,36,19)+stroke(14,63,356,63,guide)+graphs[kind](rows,k,extra)+stroke(14,328,356,328,guide)+wrap(foot,361,15,muted,500)+'</svg>';
  }
  function mount(root,api,frames) {
    let last='';
    return {render(step,p){
      const k=api.reduced()?1:Math.min(1,p*4);
      const frame=Math.round(32*k),id=step+'-'+frame;
      if(id===last)return;
      last=id;
      root.innerHTML=render(frames[step],1-(1-frame/32)**3);
    }};
  }
  function lab(box,api,cfg){
    const [title,hint,axes,states]=cfg;
    const idx=axes.map(()=>0),$=s=>box.querySelector(s);
    const opts=axes.map(([label,choices,how],i)=>{
      const range=how==='range',html=range?
        '<output for="ml-input-'+i+'"></output><input aria-label="'+esc(label)+'" type="range" min="0" max="'+(choices.length-1)+'" step="1" value="0" id="ml-input-'+i+'">'+
        '<div class="ml-ends"><span>'+esc(fmt(choices[0]))+'</span><span>'+esc(fmt(choices.at(-1)))+'</span></div>':
        '<div class="ml-choices">'+choices.map((c,j)=>'<button type="button" class="btn ghost small" data-value="'+j+'">'+esc(fmt(c))+'</button>').join('')+'</div>';
      return '<fieldset data-axis="'+i+'"><legend>'+esc(label)+'</legend>'+html+'</fieldset>';
    }).join('');
    box.innerHTML='<div class="block-hd"><span class="t"><i>Практикум</i>'+esc(title)+'</span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div><div class="work">'+
      '<p class="hint">'+esc(hint)+'</p><div class="ml-study"><div class="ml-options">'+opts+
      '</div><div class="ml-figure"></div></div><div class="outcome" role="status"></div><button type="button" class="btn ghost small" data-pin>Сохранить для сравнения</button><div class="ml-saved" hidden></div></div>';
    let state,tag;
    function draw(){
      let id=0;
      axes.forEach(([label,choices,how],i)=>{
        const field=$('[data-axis="'+i+'"]');
        if(how==='range'){
          const el=field.querySelector('input'),value=fmt(choices[idx[i]]);
          el.value=idx[i];el.setAttribute('aria-valuetext',value);field.querySelector('output').textContent=value;
        }else field.querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(idx[i]===j)));
        id=id*choices.length+idx[i];
      });
      state=states[id];
      tag=axes.map(([label,choices],i)=>label+' — '+fmt(choices[idx[i]])).join(' · ');
      $('.ml-figure').innerHTML=render(state[0]);
      $('.outcome').innerHTML='<b>'+esc(state[1])+'</b><span>'+esc(state[2])+'</span>';
      box.dataset.state=id;
    }
    const forget=()=>{ $('.ml-saved').hidden=true;$('.ml-saved').replaceChildren();$('[data-pin]').textContent='Сохранить для сравнения'; };
    box.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-reset')){idx.fill(0);forget();draw()}
      if(b.hasAttribute('data-pin')){
        const h=$('.ml-saved');
        if(!h.hidden){forget();return}
        h.innerHTML='<span>'+esc(tag)+'</span><b>'+esc(state[1])+'</b><div class="ml-figure">'+render(state[0])+'</div><span>'+esc(state[2])+'</span>';
        h.hidden=false;b.textContent='Убрать сохранённый результат';
      }
      if(b.hasAttribute('data-value')){idx[+b.closest('fieldset').dataset.axis]=+b.dataset.value;draw()}
    });
    box.addEventListener('input',e=>{if(e.target.type==='range'){idx[+e.target.closest('fieldset').dataset.axis]=+e.target.value;draw()}});
    draw();
    const vote=document.querySelector('[data-ml-vote]');
    if(vote){
      const picks=vote.querySelectorAll('input'),action=vote.querySelector('button');
      const verdict=vote.querySelector('[data-ml-verdict]'),line=vote.querySelector('[role=status]');
      vote.addEventListener('change',()=>action.disabled=false);
      action.addEventListener('click',()=>{
        if(!verdict.hidden){
          verdict.hidden=true;line.textContent='';
          picks.forEach(i=>{i.checked=false;i.disabled=false});
          action.textContent='Открыть контроль';action.disabled=true;picks[0].focus();return;
        }
        const i=vote.querySelector(':checked');
        if(!i)return;
        picks.forEach(t=>t.disabled=true);
        verdict.hidden=false;line.textContent='Ваш выбор — '+i.value+'. '+i.dataset.reply;
        action.textContent='Повторить выбор';
      });
    }
    return {describe:()=>tag+'. '+state[1]+'. '+state[2]};
  }
  return {mount,lab,render};
})();
