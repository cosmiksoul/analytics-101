window.AIPlots = {
  create(frames,experiments){
  'use strict';
// Данные сцены вычисляются по шагу и позиции воспроизведения.
  const teal = '#59e2c3', coral = '#ff9d87', iris = '#b7acff',
        white = '#edf4ff', blue = '#8dc8ff', faint = '#b1c2d7', line = '#324260', dark = '#111c30';
  const sw = [iris,teal,coral];
  const text = (x,y,t,c=white,sz=15,weight=550,a='start') =>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${a}" style="font:${weight} ${sz}px var(--ui);font-variant-numeric:tabular-nums">${t}</text>`;
  const rect = (x,y,w,h,fill,rad=6,stroke='none') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rad}" stroke="${stroke}"/>`;
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c,w=2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function mount(root,api){
    root.innerHTML=`<svg class="ai-scene" role="img" viewBox="0 0 372 324"></svg>`;
    const svg=root.firstElementChild;
    let last='',anim;
    return {render(k,p){
      const step=String(k);
      if(step!==last){
        const [title,picture]=frame(k);
        svg.setAttribute('aria-label',title);
        svg.innerHTML=picture;
        anim=[...svg.querySelectorAll('[data-move]')].map(el=>[el,el.dataset.move.split(',').map(Number)]);
        last=step;
      }
      for(const [el,[dx,dy,offset=0]] of anim){
        const t=Math.max(0,Math.min(1,(p-offset)*2.3));
        const remain=(1-t)*(1-t)*(1-t);
        el.setAttribute('transform','translate('+(dx*remain)+' '+(dy*remain)+')');
        el.setAttribute('opacity',String(1-.48*remain));
      }
    }};
  }
  const motion=(s,x,y=0,delay=0)=>`<g data-move="${x},${y},${delay}">${s}</g>`;
  const b=(name,value,label,selected=false)=>`<button type="button" class="ai-choice" data-key="${name}" data-val="${value}" aria-pressed="${selected}">${label}</button>`;
  const row=(name,label,opts)=>`<div class="ai-row" role="group" aria-label="${label}"><strong>${label}</strong><div class="ai-opts">${opts.map(([v,t])=>b(name,v,t)).join('')}</div></div>`;
  const range=(key,title,a,z,v)=>`<label class="ai-slide"><span>${title}</span><input type="range" min="${a}" max="${z}" step="1" value="${v}" data-input="${key}"><output></output></label>`;
  function panel(box,title,hint,controls,initial,view,change){
    box.innerHTML=`<div class="block-hd"><span class="t">${title}</span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>
      <div class="ai-shell"><div class="ai-hint">${hint}</div><div class="ai-controls">${controls}</div><div class="ai-result"></div>
      <div class="ai-msg" role="status" aria-live="polite"></div></div>`;
    const result=box.querySelector('.ai-result'), status=box.querySelector('.ai-msg');
    let s={...initial},desc='';
    function update(){
      for(const el of box.querySelectorAll('[data-key]')){
        const key=el.dataset.key;
        el.setAttribute('aria-pressed',String(String(s[key])===el.dataset.val));
      }
      for(const el of box.querySelectorAll('[data-input]')){
        const key=el.dataset.input;
        el.value=s[key];
        const shown=key==='draw'?(+s[key]/100).toFixed(2).replace('.',','):String(s[key]);
        el.parentElement.querySelector('output').textContent=shown;
        el.setAttribute('aria-valuetext',shown);
      }
      const [html,msg,extra='']=view(s,box);
      result.innerHTML=html;status.textContent=msg;
      desc=title+'. '+extra+' '+msg;
    }
    function apply(key,val){
      if(change)change(s,key,val);else s[key]=val;
      update();
    }
    box.addEventListener('click',ev=>{
      if(ev.target.closest('[data-reset]')){s={...initial};update();return}
      const el=ev.target.closest('[data-key]');
      if(el&&!el.disabled)apply(el.dataset.key,el.dataset.val);
    });
    box.addEventListener('input',ev=>{if(ev.target.dataset.input)apply(ev.target.dataset.input,Number(ev.target.value))});
    update();return {describe:()=>desc};
  }

  // Координаты рисунка стабильны во всех состояниях опыта и при перемотке.
  const gold = '#ffcb73', light=[teal,gold,iris,coral], dim=['#143c40','#493921','#302d55','#492e36'];
  const ink=i=>light[i]||faint, wash=i=>dim[i]||'#17263c';
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const val = v => typeof v==='number' ? v.toLocaleString('ru-RU',{maximumFractionDigits:4}) : String(v);
  const measure = document.createElement('canvas').getContext('2d');
  function label(x,y,t,max,c=white,sz=15,bold=550,anchor='start'){
    const s=val(t);
    measure.font=`${bold} ${sz}px system-ui, sans-serif`;
    const w=measure.measureText(s).width;
    const width=w>max*.94?` textLength="${max*.94}" lengthAdjust="spacingAndGlyphs"`:'';
    return text(x,y,esc(s),c,sz,bold,anchor).replace('<text ',`<text${width} `);
  }
  function draw(d,k,animate){
    const [kind,head,rows,foot]=d;
    const receipt=window.PAGE.id==='ai-8-1';
    const move=(s,x,y,i)=>animate?motion(s,x,y,Math.min(.4,i*.048)):s;
    const L=rows.length, h=220/L, mid=i=>55+h*(i+.5);
    let ctx=label(10,27,head,animate?291:350,white,17,660);
    if(animate)ctx+=rect(307,6,56,28,'#1b2c45',12)+label(335,25,`${k+1} / 8`,50,blue,13,600,'middle');
    ctx+=path('M10 41H362 M10 288H362',line,1)+label(186,312,foot,354,faint,14,560,'middle');
    const values=rows.flatMap(r=>r.slice(1)).filter(v=>typeof v==='number');
    const lo=Math.min(0,...values), hi=Math.max(0,...values), span=hi-lo||1;
    if(kind==='bars'){
      const px=v=>117+(v-lo)*174/span;
      const base=px(0);
      ctx+=path(`M${base} 52V278`,'#45577a',1);
      rows.forEach(([s,...vs],i)=>{
        const y=mid(i),bh=Math.min(23,(h-7)/vs.length-2);
        ctx+=label(8,y+5,s,103,faint,14);
        vs.forEach((v,j)=>{
          let a=y+(j-(vs.length-1)/2)*(bh+2),dx=px(v)-base;
          ctx+=rect(117,a-bh/2,174,bh,'#203049',3)+move(rect(Math.min(px(v),base),a-bh/2,Math.max(Math.abs(dx),1.2),bh,ink(j),3),-dx*.23,0,i)
            +label(363,a+5,v,66,ink(j),Math.min(15,bh+3),640,'end');
        });
      });
    }else if(kind==='line'){
      const x=i=>48+302*i/Math.max(1,L-1),y=v=>242-(v-lo)*165/span;
      for(let j=0;j<=4;j++){
        const v=lo+span*j/4;
        ctx+=label(39,y(v)+4,v,36,faint,11,520,'end')+path(`M45 ${y(v)}H358`,line,1);
      }
      rows.forEach(([s],i)=>{
        if(L<9||i%2===0||i===L-1)ctx+=label(x(i),268,s,Math.min(51,310/Math.max(1,L-1)),faint,12,550,'middle');
      });
      for(let j=1;j<rows[0].length;j++){
        const ps=rows.map((r,i)=>[x(i),y(r[j])]);
        const curve='M'+ps.map(p=>p.join(' ')).join(' L');
        if(j===1)ctx+=`<path d="${curve} V242 H48Z" fill="${teal}" opacity=".085"/>`;
        ctx+=path(curve,ink(j-1),2.6);
        ps.forEach(([a,b],i)=>{
          ctx+=move(dot(a,b,5,'#13253c')+dot(a,b,3.8,ink(j-1)),0,10,i);
          if(L<=7||i===L-1||i===0)ctx+=label(a,b+(j===2?16:-10),rows[i][j],Math.min(41,294/L),ink(j-1),12,640,'middle');
        });
      }
    }else if(kind==='strip'){
      const N=Math.max(...rows.map(r=>r[1].length)),cw=250/N,bh=Math.min(39,h-12);
      rows.forEach(([s,tokens],i)=>{
        ctx+=label(9,mid(i)+5,s,93,white,14,550);
        tokens.forEach((c,j)=>{
          const x=111+cw*j,y=mid(i)-bh/2,w=cw-3;
          let cell=rect(x,y,w,bh,wash(c),Math.min(5,w/5),ink(c));
          if(c>=0)cell+=rect(x+2,y+2,w-4,bh-4,ink(c),Math.min(4,w/7));
          if(c===1)cell+=path(`M${x+w/2} ${y+5}v${bh-10}`,'#4e3918',1.8);
          if(c===2)cell+=dot(x+w/2,mid(i),Math.min(3,w/4),'#262245');
          if(c===3)cell+=path(`M${x+3} ${y+bh-5}l${w-6} ${10-bh}`,'#5d292b',1.6);
          ctx+=move(cell,0,9,i+j);
        });
      });
    }else if(kind==='grid'){
      const H=Math.min(50,h),W=272/Math.max(1,rows[0].length-1),top=165-H*L/2;
      const ceilings=rows[0].map((_,j)=>Math.max(.001,...rows.slice(1).map(r=>Number.isFinite(r[j])?Math.abs(r[j]):0)));
      rows.forEach((r,i)=>r.forEach((v,j)=>{
        const a=j?92+(j-1)*W:6,w=j?W:83,y=top+i*H,header=i===0||j===0;
        const shade=typeof v==='number'&&v!==0? (v<0?3:0):/^(✓|да|ok|\+)$/i.test(v)?0:/^(нет|×|✗|сбой|ошибка)$/i.test(v)?3:-1;
        const fill=header?'#1e2d46':wash(shade);
        let cell=rect(a,y,w-4,H-4,fill,5);
        if(!header&&typeof v==='number'&&L>2)cell+=rect(a+3,y+H-8,(w-10)*Math.abs(v)/ceilings[j],2.4,ink(shade),1);
        cell+=label(a+(w-4)/2,y+H/2+3,v,w-8,header?faint:shade===-1?white:ink(shade),Math.min(15,H*.43),header?530:640,'middle');
        ctx+=move(cell,0,header?0:8,i);
      }));
    }else if(kind==='timeline'){
      const H=Math.min(59,h),Y=i=>165+H*(i-(L-1)/2);
      if(L>1)ctx+=path(`M109 ${Y(0)}V${Y(L-1)}`,'#425274',3);
      rows.forEach(([at,s,c],i)=>{
        const y=Y(i),hh=Math.min(41,H-5);
        ctx+=label(91,y+5,at,86,ink(c),15,620,'end')+dot(109,y,8,wash(c))+dot(109,y,4.7,ink(c));
        ctx+=move(rect(128,y-hh/2,234,hh,wash(c),8)+label(140,y+5,s,211,white,15),11,0,i);
      });
    }else if(kind==='paper'){
      const H=Math.min(43,206/L),top=165-H*L/2;
      if(receipt){
        const edge='l-9 5 -9 -5 '.repeat(18);
        ctx+='<path d="M24 '+(top-9)+' H348 V'+(top+H*L+5)+' '+edge+'Z" fill="#e1e9e9"/>';
      }else ctx+=rect(13,top-9,346,H*L+18,'#152237',9,'#35486a');
      rows.forEach(([s,c],i)=>{
        const y=top+H*(i+.5);
        let item=dot(40,y,2.4,receipt?'#506270':ink(c));
        if(c>=0)item+=rect(52,y-H/2+2,receipt?289:299,H-4,wash(c),6)+rect(52,y-H/2+5,3,H-10,ink(c),1);
        ctx+=move(item+label(64,y+5,s,receipt?271:280,c<0?(receipt?'#142536':white):ink(c),15,c<0?500:640),c>=0?10:0,0,i);
      });
    }else if(kind==='flow'){
      const [nodes,edges]=rows,N=nodes.length;
      // Раскладываем граф по расстоянию от начала. Обратные связи идут вдоль края.
      const depths=nodes.map(()=>-1);
      const queue=[];
      nodes.forEach((v,i)=>{if(!edges.some(([a,b])=>b===i)){depths[i]=0;queue.push(i)}});
      if(!queue.length){depths[0]=0;queue.push(0)}
      while(queue.length){const a=queue.shift();for(const [u,v] of edges)if(u===a&&depths[v]<0){depths[v]=depths[a]+1;queue.push(v)}}
      for(let j=0;j<N;j++)if(depths[j]<0)depths[j]=Math.min(j,Math.max(...depths)+1);
      const D=Math.max(...depths)+1;
      const stacked=D>3||Math.max(...depths.map(q=>depths.filter(d=>d===q).length))>4;
      const coords=nodes.map((_,i)=>{
        const group=depths.map((d,j)=>d===depths[i]?j:-1).filter(j=>j>=0),ord=group.indexOf(i);
        if(stacked){
          const cols=N<=6?2:3,r=Math.floor(i/cols),col=r%2?cols-1-i%cols:i%cols;
          return [14+344/cols*(col+.5),57+211/Math.ceil(N/cols)*(r+.5),cols===2?123:94,40];
        }
        return [14+344/D*(depths[i]+.5),53+222/group.length*(ord+.5),Math.min(135,344/D-21),Math.min(50,222/group.length-14)];
      });
      edges.forEach(([a,b],j)=>{
        const [x,y,w,h]=coords[a],[u,v,W,H]=coords[b],c=ink(nodes[b][1]);
        const dx=u-x,dy=v-y,r=dx>=0?1:-1,t=dy>=0?1:-1;
        let from=[x,y],to=[u,v],bend=[],angle=0;
        if(!dx&&Math.abs(dy)>4&&Math.abs(a-b)<=3&&a!==b){
          from=[x,y+t*h/2];to=[u,v-t*H/2];angle=t*Math.PI/2;
        }else if(dx&&(!stacked||Math.abs(dy)<2)&&Math.abs(a-b)<N&&Math.abs(dx)<209){
          from=[x+r*w/2,y];to=[u-r*W/2,v];bend=[[x+dx/2,y],[x+dx/2,v]];angle=r>0?0:Math.PI;
        }else{
          const edge=x>=186?365:7,turn=u>=186?365:7,alt=dy<0?47:282;
          from=[x+(x>=186?1:-1)*w/2,y-6];to=[u+(u>=186?1:-1)*W/2,v+6];
          bend=[[edge,y-6],[edge,alt],[turn,alt],[turn,v+6]];
          angle=u>=186?Math.PI:0;
        }
        const arrow=[-1,1].map(m=>[to[0]-7*Math.cos(angle+.48*m),to[1]-7*Math.sin(angle+.48*m)]);
        ctx+=path('M'+[from,...bend,to].map(p=>p.join(' ')).join(' L'),c,1.7)
            +path('M'+[arrow[0],to,arrow[1]].map(p=>p.join(' ')).join(' L'),c,1.9);
      });
      nodes.forEach(([s,c],j)=>{
        const [x,y,w,h]=coords[j];
        ctx+=move(rect(x-w/2,y-h/2,w,h,wash(c),11,ink(c))+label(x,y+5,s,w-11,c<0?white:ink(c),14,600,'middle'),0,-7,j);
      });
    }
    return ctx;
  }
  function alt(d){
    const [kind,head,rows,foot]=d;
    let items;
    if(kind==='flow')items=rows[0].map(r=>r[0]).concat(rows[1].map(([a,b])=>rows[0][a][0]+' → '+rows[0][b][0]));
    else if(kind==='strip')items=rows.map(([t,cs])=>t+' '+cs.map(n=>['бирюза','золото','сиреневый','коралл'][n]||'пусто').join(', '));
    else items=rows.map(r=>(kind==='paper'||kind==='timeline'?r.slice(0,-1):r).map(val).join(' '));
    return [head,...items,foot].join('. ');
  }
  function frame(k){return [alt(frames[k]),draw(frames[k],k,true)]}
  function experiment(box,id){
    const {title,hint,axes,cases}=experiments[id];
    let init={};
    const controls=axes.map(([name,options,kind],i)=>{
      const key='axis'+i;init[key]=0;
      return kind==='range'?range(key,esc(name),0,options.length-1,0):row(key,esc(name),options.map((v,j)=>[j,esc(v)]));
    }).join('');
    return panel(box,esc(title),esc(hint),controls,init,(s,root)=>{
        const indices=axes.map((a,i)=>s['axis'+i]);
        const [d,metric,detail]=cases[indices.join('.')];
        root.querySelectorAll('input[data-input]').forEach(el=>{
          const i=+el.dataset.input.slice(4),v=val(axes[i][1][indices[i]]);
          el.parentElement.querySelector('output').textContent=v;el.setAttribute('aria-valuetext',v);
        });
        const desc=alt(d);
        const pic=`<div class="ai-plot"><svg role="img" aria-label="${esc(desc)}" viewBox="0 0 372 324">${draw(d,0,false)}</svg></div>`;
        return [pic+`<div class="ai-reading">${esc(metric)}</div>`,String(detail),metric+'. '+desc];
      });
  }
  const lab=box=>experiment(box,0),test=box=>experiment(box,1);

    return {mount,lab,test};
  }
};
