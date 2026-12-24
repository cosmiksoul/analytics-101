// Векторные сцены DE. Координаты в едином поле 400 × 264. Урок передаёт
// рисунок своего шага, движок управляет временем, паузой и перемоткой.
(() => {
  const mint = '#56ebc6', blue = '#7dc3ff', violet = '#bc9cff', gold = '#ffcc73',
        red = '#ff837c', ink = '#edf5ff', dim = '#a6bad2', rail = '#384d68', navy = '#101d30';
  const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const each = (list, draw) => list.map(draw).join('');
  const repeat = (n, draw) => each(Array.from({length:n}, (_,i)=>i), draw);
  const path = (d,c=rail,w=2,dash='',fill='none') =>
    `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash || 'none'}" fill="${fill}"/>`;
  const box = (x,y,w,h,c=rail,fill=navy,r=7,dash='') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke="${c}" stroke-width="1.5" stroke-dasharray="${dash || 'none'}" fill="${fill}"/>`;
  const dot = (x,y,r,c=mint,fill=c) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="2" fill="${fill}"/>`;
  // Максимальная ширина измеряется по фактическому шрифту после его загрузки.
  const txt = (x,y,value,size=17,c=ink,width=390,anchor='middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" fill="${c}" data-room="${width}">${esc(value)}</text>`;
  const badge = (x,y,w,s,c=mint,h=36) =>
    box(x-w/2,y-h/2,w,h,c,navy,9)+box(x-w/2,y-h/2,w,h,'none',c+'16',9)+txt(x,y,s,17,c,w-10);
  const appear = (s,delay=0,x=0,y=9) => `<g data-in="${delay} ${x} ${y}">${s}</g>`;
  const track = (d,c=mint,delay=0,w=2.5) => path(d,rail,w)+
    `<g data-route="${delay}"><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" pathLength="1" stroke-dasharray="1 1"/>
    <g>${dot(0,0,8,'none',c+'35')}${dot(0,0,3,c,ink)}</g></g>`;
  const mark = (x,y,ok=true,c=ok?mint:red) => dot(x,y,12,c,navy)+
    path(ok?`M${x-6} ${y}l4 5 8-10`:`M${x-5} ${y-5}l10 10m-10 0l10-10`,c,2.6);
  const fmt = n => n.toLocaleString('ru-RU');
  // Таблица с выделением на уровне отдельного поля. Ячейка [значение, цвет].
  function table(rows, widths, y=18, height=43, left=(400-widths.reduce((a,b)=>a+b,0))/2) {
    return each(rows,(row,i)=>{
      let x=left;
      return each(row,(value,j)=>{
        const [s,c]=Array.isArray(value)?value:[value,i?ink:dim], w=widths[j], top=y+i*height;
        const active=![ink,dim,rail].includes(c);
        const cell=box(x+1,top+1,w-3,height-3,active?c:rail,active?c+'1c':navy,4)+
          txt(x+w/2,top+height/2,s,i?17:15,c,w-10);
        x+=w;
        return active?appear(cell,i*.065,0,5):cell;
      });
    });
  }
  // Столбцы растут от нуля. Подписи могут показывать валюту или единицы.
  function bars(data, max=Math.max(...data.map(a=>a[1]),1), unit='') {
    const step=370/data.length;
    return repeat(4,i=>path('M12 '+(213-48*i)+'h376',rail,1,i?'3 6':''))+
      each(data,([label,value,c=mint,display],i)=>{
        const x=15+step*(i+.5), w=Math.min(72,step*.61), h=value/max*149;
        const bar=h?`<g data-grow="${i*.065} ${213}">`+
          box(x-w/2,213-h,w,h,c,c+'48',4)+box(x-w/2,213-h,w,4,'none',c,2)+'</g>':'';
        return bar+appear(txt(x,193-h,display??fmt(value)+unit,19,c,step-5),i*.065)+txt(x,237,label,16,ink,step-3);
      });
  }
  // Полупрозрачная стопка страниц в параллельной проекции.
  function stack(x,y,w,n,c=blue,active=-1) {
    return repeat(n,i=>{
      const top=y-i*13, t=i===active?gold:c, a=w/2, b=w*.19;
      const face=path(`M${x-a} ${top}v8l${a} ${b} ${a} -${b}v-8Z`,t,1,'',navy)+
        path(`M${x} ${top+b}v8l${a} -${b}v-8Z`,'none',0,'',t+'58')+
        path(`M${x-a} ${top}l${a} -${b} ${a} ${b} -${a} ${b}Z`,t,1.5,'',navy)+
        path(`M${x-a} ${top}l${a} -${b} ${a} ${b} -${a} ${b}Z`,'none',0,'',t+'36');
      return appear(face,i*.045,0,-12);
    });
  }
  // Узел [x, y, подпись, ширина, цвет], ребро [откуда, куда, цвет].
  function graph(nodes,edges) {
    return each(edges,([a,b,c],i)=>{
      const [x,y]=nodes[a], [u,v]=nodes[b], m=(x+u)/2, n=(y+v)/2;
      const d='M'+x+' '+y+(Math.abs(x-u)>Math.abs(y-v)?
        `C${m} ${y} ${m} ${v} ${u} ${v}`:`C${x} ${n} ${u} ${n} ${u} ${v}`);
      return c?track(d,c,Math.min(.45,i*.08),3):path(d,rail,2,'5 6');
    })+each(nodes,([x,y,s,w,c=dim],i)=>{
      const node=badge(x,y,w,s,c,38);
      return c===dim?node:appear(node,i*.05,0,5);
    });
  }
  const pen={mint,blue,violet,gold,red,ink,dim,rail,navy,each,repeat,path,box,dot,txt,badge,appear,track,mark,fmt,table,bars,stack,graph};

  function fit(root) {
    const labels=Array.from(root.querySelectorAll('text[data-room]'));
    labels.forEach(el=>el.removeAttribute('textLength'));
    const wide=labels.filter(el=>el.getComputedTextLength()>Number(el.dataset.room));
    wide.forEach(el=>{
      el.setAttribute('lengthAdjust','spacingAndGlyphs');
      el.setAttribute('textLength',el.dataset.room);
    });
  }
  function animate(root) {
    const actions=[];
    root.querySelectorAll('[data-in]').forEach(el=>{
      const [delay,x,y]=el.dataset.in.split(' ').map(Number);
      actions.push([delay,t=>{
        el.setAttribute('opacity',.24+.76*t);
        el.setAttribute('transform',`translate(${x*(1-t)} ${y*(1-t)})`);
      }]);
    });
    root.querySelectorAll('[data-grow]').forEach(el=>{
      const [delay,y]=el.dataset.grow.split(' ').map(Number);
      actions.push([delay,t=>el.setAttribute('transform',`translate(0 ${y*(1-t)}) scale(1 ${t})`)]);
    });
    root.querySelectorAll('[data-route]').forEach(el=>{
      const [route,head]=el.children, length=route.getTotalLength();
      actions.push([Number(el.dataset.route),t=>{
        const p=route.getPointAtLength(t*length);
        route.setAttribute('stroke-dashoffset',1-t);
        head.setAttribute('transform',`translate(${p.x} ${p.y})`);
        head.setAttribute('opacity',t===0?0:1);
      }]);
    });
    return p=>actions.forEach(([delay,fn])=>{
      const t=Math.min(1,Math.max(0,(p-delay)/Math.min(.6,1-delay)));
      fn(t*t*(3-2*t));
    });
  }

  // Индексы шагов с ошибками и пропусками отсчитываются от нуля, как k.
  window.deScene = (root,frames,draw,warningSteps=[]) => {
    root.classList.add('de-art');
    let last=-1, tick;
    document.fonts?.ready.then(()=>fit(root));
    return {render(k,p){
      if (last!==k) {
        const f=frames[k], art=draw(k,f,pen);
        root.classList.toggle('de-warn',warningSteps.includes(k));
        const {svg,from=f[2],to=f[4],action=f[3],result=f[5]}=typeof art==='string'?{svg:art}:art;
        root.innerHTML=`<div class="de-context"><span>${esc(from)}</span><i></i><span>${esc(to)}</span></div>
          <svg viewBox="0 0 400 264" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${esc(f[0]).replaceAll('"','&quot;')}">${svg}</svg>
          <div class="de-summary"><span>${esc(action)}</span>${result?'<strong>'+esc(result)+'</strong>':''}</div>`;
        fit(root);
        tick=animate(root);
        last=k;
      }
      tick(p);
    }};
  };
})();
