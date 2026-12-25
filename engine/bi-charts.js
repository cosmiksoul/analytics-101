/* Рисунки главы BI. Координаты внутри SVG заданы в сетке 400 на 340.
   В режиме упражнения таблица строится из тех же строк, что и рисунок. */
window.BICharts = (() => {
  'use strict';
  const blue='#88c6ff', teal='#5ee2c1', apricot='#ffbc7b', violet='#c7afff';
  const paper='#0d1626', ink='#f2f6ff', dim='#c0cce1', quiet='#8d9fba', hair='#354860', panel='#19283f';
  const colors=[blue,apricot,teal,violet,'#f5a6bf','#e3e887'];
  const esc = s => String(s ?? '—').replace(/[<>"&']/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;','&':'&amp;',"'":'&#39;'})[c]);
  const bounded=(x,a,b)=>Math.max(a,Math.min(x,b));
  const numFmt = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
  const fmt = n=>typeof n==='number'?numFmt.format(n).replace('-','−'):String(n??'—');
  const number=v=>typeof v==='number'?v:parseFloat(String(v).replace(/[\s\u00a0\u202f]/g,'').replace(',','.').replace('−','-'));
  const box=(x,y,w,h,c=panel,r=5,other='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" fill="${c}" rx="${r}" ${other}/>`;
  const line=(x,y,a,b,c=hair,w=1,dash='')=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none"/>`;
  const circ=(x,y,r,c,stroke=c,w=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const path=(d,c,w=2,dash='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  let ctx;
  const lengths=new Map();
  function width(s,px,bold){
    const key=s+'|'+px+'|'+bold;
    if(lengths.has(key))return lengths.get(key);
    ctx=ctx||document.createElement('canvas').getContext('2d');
    ctx.font=bold+' '+px+'px "Segoe UI", Arial, sans-serif';
    const w=ctx.measureText(s).width;
    if(lengths.size<2400)lengths.set(key,w);
    return w;
  }
  function txt(x,y,s,w=364,px=15,c=ink,anchor='start',bold=500){
    s=fmt(s);
    const target=Math.max(2,w),size=Math.min(px,Math.max(12,px*target/(width(s,px,bold)+1)));
    const compress=width(s,size,bold)>target-1?` textLength="${target}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}" style="font:${bold} ${size.toFixed(2)}px 'Segoe UI',Arial,sans-serif;font-variant-numeric:tabular-nums"${compress}>${esc(s)}</text>`;
  }
  function lines(x,y,s,w,px,c=ink,anchor='start',bold=550){
    s=fmt(s).trim();
    if(width(s,px,bold)<w*1.12||!s.includes(' '))return txt(x,y,s,w,px,c,anchor,bold);
    const words=s.split(/\s+/);
    let at=1,best=Infinity;
    for(let i=1;i<words.length;i++){
      const delta=Math.abs(words.slice(0,i).join(' ').length-words.slice(i).join(' ').length);
      if(delta<best){at=i;best=delta;}
    }
    const a=words.slice(0,at).join(' '), b=words.slice(at).join(' ');
    return txt(x,y-px*.69,a,w,px,c,anchor,bold)+txt(x,y+px*.72,b,w,px,c,anchor,bold);
  }
  function gray(c){
    if(!/^#[a-f\d]{6}$/i.test(c))return c;
    const a=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    const k=Math.round(a[0]*.299+a[1]*.587+a[2]*.114);
    return `rgb(${k},${k},${k})`;
  }
  function plot(vis,progress=1,id='bi',scene=false) {
    const [kind,head,rows,foot,o={}]=vis, count=rows.length;
    const p=bounded(progress,0,1), unit=o.unit||'', names=o.names||[];
    const cv=c=>o.gray?gray(c):c;
    const warn=cv(apricot),accent=cv(teal),second=cv(violet);
    const focus=i=>Number.isInteger(o.highlight)&&o.highlight===i;
    const tone=(i,c=teal)=>cv((o.colors||[])[i]||(o.categorical?colors[i%colors.length]:Number.isInteger(o.highlight)?focus(i)?teal:'#8298b4':c));
    const val=v=>v==null?'—':fmt(v)+unit;
    const polar=v=>(v>0?'+':'')+val(v);
    const center=(x,y,s,w,px,c,b)=>txt(x,y,s,w,px,c,'middle',b);
    const end=(x,y,s,w,px,c,b)=>txt(x,y,s,w,px,c,'end',b);
    const stagger=i=>bounded(p*1.24-i/Math.max(1,count-1)*.24,0,1);
    let art='', special='';
    const legend=(a=accent,b=second)=>{
      if(kind==='stack'&&names.length===3)return names.map((s,i)=>box(10+i*128,54,12,12,[accent,second,warn][i],2)+txt(27+i*128,66,s,105,14,dim)).join('');
      return names.slice(0,2).map((s,i)=>box(10+i*194,54,13,13,i?b:a,i?1:7)+txt(30+i*194,66,s,165,14,dim)).join('');
    };
    const fvalues=rows.flatMap(r=>r.slice(1).filter(x=>typeof x==='number'));
    if(['bars','dot','pair','stack','interval'].includes(kind)){
      const range=kind==='interval',pair=kind==='pair', stack=kind==='stack', dot=kind==='dot';
      const totals=rows.map(r=>stack?r.slice(1).reduce((a,b)=>a+b,0):r[1]);
      let lo=o.min??Math.min(0,...fvalues), hi=o.max??Math.max(0,...fvalues,...totals);
      if(hi<=lo)hi=lo+1;
      const base=bounded(0,lo,hi),dual=pair||stack;
      const left=bounded(Math.max(...rows.map(r=>width(r[0],14,500)))+23,66,121);
      const right=o.hide?385:dual||range?301:305;
      const scale=x=>left+(right-left)*bounded((x-lo)/(hi-lo),0,1), z=scale(base);
      const breaks=o.breaks||[],top=dual&&names.length?78:55;
      const step=(246-top-breaks.length*8)/count;
      if(dual&&names.length)art+=legend();
      const ticks=lo<0&&hi>0?[lo,0,hi]:[lo,hi];
      for(const tick of ticks){
        const x=scale(tick);
        art+=line(x,top,x,248,tick===base?quiet:hair,tick===base?1.3:1,'3 3');
        if(!o.hide&&(tick!==0||Math.min(x-left,right-x)>46||ticks.length===2)){
          art+=txt(x,266,val(tick),Math.min(84,(right-left)*.41),13,dim,tick===lo?'start':tick===hi?'end':'middle');
        }
      }
      rows.forEach(([label,a,b,c],i)=>{
        const y=top+(i+.5)*step+8*breaks.filter(n=>i>=n).length;
        const u=stagger(i), h=Math.min(step*.56,22);
        const color=tone(i,a<0?apricot:teal);
        const barOne=(v,dy,ht,col,from=base)=>{
          const x0=scale(from), x1=x0+(scale(v)-x0)*u;
          return v==null?'':v===from?line(x0,y+dy-ht/2,x0,y+dy+ht/2,col,1.3):box(Math.min(x0,x1),y+dy-ht/2,Math.abs(x1-x0),ht,col,Math.min(3,ht/3));
        };
        if(breaks.includes(i))art+=line(11,y-step/2-4,389,y-step/2-4,hair);
        const lbl=(o.marks?.[i]!=null?o.marks[i]+' ':'')+label;
        art+=end(left-10,y+5,lbl,left-17,15,focus(i)?accent:ink,focus(i)?700:500);
        if(dot){
          art+=line(left,y,right,y,hair)+circ(z+(scale(a)-z)*u,y,5.6,color,paper,1);
        }else if(range){
          const x=scale(a),x2=x+(scale(b)-x)*u;
          art+=line(x,y,x2,y,color,4)+line(x,y-7,x,y+7,color,2)+line(x2,y-7,x2,y+7,color,2);
          if(c!=null)art+=circ(scale(c),y,6,ink,paper,2);
        }else if(stack){
          art+=barOne(a,0,h,accent)+barOne(a+b,0,h,second,a);
          if(c!=null)art+=barOne(a+b+c,0,h,warn,a+b);
        }else if(pair){
          art+=barOne(a,-h*.32,h*.52,accent)+barOne(b,h*.32,h*.52,second);
        }else art+=barOne(a,0,h,color);
        if(o.hide)return;
        if(dual&&count>4)art+=end(390,y+5,rows[i].slice(1).map(fmt).join(' / '),82,13,ink,600);
        else if(stack&&c!=null)art+=end(390,y+5,[a,b,c].map(fmt).join(' / '),82,13,ink,600);
        else if(dual)art+=end(390,y-5,val(a),83,14,accent,600)+end(390,y+15,val(b),83,14,second,600);
        else if(range)art+=end(390,y+(c==null?5:-5),fmt(a)+'…'+val(b),82,13,dim,600)+(c==null?'':end(390,y+15,val(c),82,14,ink,650));
        else art+=end(390,y+5,lo<0?polar(a):val(a),79,16,focus(i)?accent:ink,650);
      });
      if(o.plan!=null)art+=line(scale(o.plan),top,scale(o.plan),248,warn,1.6,'5 3');
    }else if(kind==='bubbles'){
      const d=380/count,m=Math.max(...fvalues,1),r=Math.min(78,d*.42);
      rows.forEach(([key,v],i)=>{
        const x=10+d*(i+.5), size=v/m;
        art+=circ(x,142,Math.max(0,r*(o.radius?size:Math.sqrt(size))*stagger(i)),tone(i,colors[i]),ink,1.2);
        art+=center(x,239,key,d-6,16,dim,500);
        if(!o.hide)art+=center(x,263,val(v),d-6,18,ink,700);
      });
    }else if(['table','matrix'].includes(kind)){
      const nc=rows[0].length;
      const sizes=rows[0].map((_,col)=>Math.max(28,...rows.map(r=>width(fmt(r[col]),15,550)+14)));
      const weights=sizes.map(w=>Math.max(3,Math.pow(w,.8)));
      const ws=weights.map(w=>w*380/weights.reduce((x,v)=>x+v,0));
      const h=Math.min(44,211/count),top=55+(211-h*count)/2;
      const vals=rows.slice(1).flatMap(r=>r.slice(1).map(number)).filter(Number.isFinite);
      const range=Math.max(1,...vals.map(Math.abs));
      const colMax=Number.isInteger(o.bars)?Math.max(1,...rows.slice(1).map(r=>Math.abs(number(r[o.bars]))||0)):1;
      rows.forEach((r,i)=>{
        const y=top+i*h, selected=i&&focus(i-1), u=stagger(i);
        art+=box(10,y,380,h-2,i===0?'#293954':selected?'#16433f':i%2?panel:'#142138',4,`opacity="${.33+.67*u}"`);
        let x=10;
        r.forEach((a,j)=>{
          const n=number(a),cell=ws[j];
          if(i&&j&&kind==='matrix'&&Number.isFinite(n))art+=box(x+1,y+1,cell-2,h-4,n<0?warn:accent,2,`opacity="${(.09+.4*Math.abs(n)/range)*u}"`);
          if(i&&j===o.bars&&Number.isFinite(n))art+=box(x+3,y+4,Math.abs(n)/colMax*(cell-6)*u,h-10,accent,3,'opacity=".32"');
          const val=fmt(a);
          art+=txt(j?x+cell-7:x+7,y+h/2+4,val,cell-14,i?15:14,i?selected?accent:ink:dim,j?'end':'start',selected||!i?650:500);
          x+=cell;
        });
      });
    }else if(kind==='cards'||kind==='flow'||kind==='timeline'||kind==='star'){
      if(kind==='cards'){
        const cols=o.cols||2,h=213/Math.ceil(count/cols),w=388/cols;
        rows.forEach(([name,a],i)=>{
          const x=10+(i%cols)*w,y=54+Math.floor(i/cols)*h;
          const clr=focus(i)?accent:tone(i,colors[i%4]);
          art+=box(x,y,w-8,h-7,focus(i)?'#16403d':panel,9)+box(x+1,y+8,3,(h-23)*stagger(i),clr,1);
          if(h<=72){
            art+=txt(x+13,y+h/2+2,name,w*.45-17,15,dim)+end(x+w-21,y+h/2+3,a,w*.53-11,18,clr,650);
          }else{
            art+=lines(x+15,y+h*.31,name,w-36,15,dim,'start',500)+lines(x+15,y+h*.68,a,w-36,21,clr,'start',700);
          }
        });
      }else if(kind==='star'){
        const positions=[[200,161],[68,85],[332,85],[68,239],[332,239]];
        rows.slice(1).forEach((row,i)=>{
          const [x,y]=positions[i+1];art+=line(200,161,200+(x-200)*p,161+(y-161)*p,focus(i+1)?accent:quiet,2);
        });
        rows.forEach(([name,a],i)=>{
          const [x,y]=positions[i];art+=box(x-61,y-29,122,58,i===0?'#18423f':panel,7,'stroke="'+(focus(i)?accent:hair)+'"')+center(x,y-5,name,111,15,ink,650)+center(x,y+16,a,111,14,i===0?accent:dim);
        });
      }else{
        const time=kind==='timeline',step=214/count;
        const gap=time?111:24,half=step*.5;
        rows.forEach(([name,a],i)=>{
          const y=53+step*(i+.5),clr=tone(i,i===count-1?teal:blue);
          if(i<count-1)art+=line(gap,y,gap,y+step*stagger(i),hair,2.4);
          if(time){
            art+=end(gap-14,y+5,name,gap-22,15,clr,650)+circ(gap,y,5,clr,paper,1)+lines(gap+14,y+5,a,258,15,ink);
          }else {
            art+=circ(gap,y,12,panel,clr,1.3)+center(gap,y+4,i+1,20,13,clr,650);
            art+=box(45,y-half+4,344,step-8,focus(i)?'#183f3b':panel,7,`opacity="${.5+.5*stagger(i)}"`);
            art+=txt(57,y+5,name,130,15,clr,'start',650);
            art+=lines(377,y+5,a,174,14,ink,'end',500);
          }
        });
      }
    }

else if(kind==='twins'){
      for(let j=0;j<2;j++){
        const [lo,hi]=o.bounds[j], x0=50+j*196,x1=x0+124,top=97,bot=231;
        const xx=i=>x0+(x1-x0)*i/Math.max(1,count-1);
        const yy=v=>bot-(bot-top)*bounded((v-lo)/(hi-lo),0,1);
        const col=j===0?accent:second;
        art+=center(x0+48,69,names[j],173,16,col,600);
        [lo,(hi+lo)/2,hi].forEach(t=>{
          art+=line(x0,yy(t),x1,yy(t),hair,1,'4 3')+end(x0-6,yy(t)+4,fmt(t),39,13,dim);
        });
        let prev;
        rows.forEach((item,i)=>{
          const a=item[j+1],x=xx(i),y=yy(a);
          art+=center(x,254,item[0],Math.min(40,(x1-x0)/(count-1)-2),13,dim);
          if(a==null){prev=null;return;}
          if(prev)art+=line(prev.x,prev.y,x,y,col,2.4);
          art+=circ(x,y,5*stagger(i),col,paper,1);
          prev={x,y};
        });
      }
    }else if(kind==='map'){
      const step=Math.ceil(count/2),max=Math.max(...fvalues,1);
      const vertices=step===3?[12,112,280,388]:[12,220,388];
      const mids=step===3?[12,133,271,388]:[12,233,388];
      const bottoms=step===3?[12,153,242,388]:[12,174,388];
      const heights=step===3?[158,138,169,154]:[149,163,165];
      special+=`<defs><pattern id="${id}-na" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" stroke="#52617b" stroke-width="1"/></pattern></defs>`;
      rows.forEach(([name,v],i)=>{
        const j=i%step, up=i<step;
        const pts=up?[[vertices[j],54],[vertices[j+1],54],[mids[j+1],heights[j+1]],[mids[j],heights[j]]]:[[mids[j],heights[j]],[mids[j+1],heights[j+1]],[bottoms[j+1],261],[bottoms[j],261]];
        const x=pts.reduce((a,b)=>a+b[0],0)/4,y=pts.reduce((a,b)=>a+b[1],0)/4;
        const q=Number.isFinite(v)&&v>=0?Math.sqrt(v/max):0;
        const fill=v==null?'url(#'+id+'-na)':cv('rgb('+Math.round(20+49*q)+','+Math.round(43+126*q)+','+Math.round(66+95*q)+')');
        art+=`<polygon points="${pts.map(a=>a.join(',')).join(' ')}" fill="${fill}" stroke="${focus(i)?ink:paper}" stroke-width="3" opacity="${.6+.4*stagger(i)}"/>`;
        const fg=q>.65?paper:ink;
        art+=center(x,y-5,name,84,15,fg,650)+center(x,y+17,val(v),86,16,fg,650);
      });
    }else if(['line','lines','columns','hist','scatter'].includes(kind)){
      const flight=kind==='lines',scatter=kind==='scatter',columns=kind==='columns'||kind==='hist';
      const multiple=kind==='line'&&rows[0].length>2;
      const all=flight?rows[0].length-1:count;
      const ticks=flight?o.labels||rows[0].slice(1).map((_,i)=>i+1):rows.map(r=>r[0]);
      const values=scatter?rows.map(r=>r[1]):fvalues;
      const left=65,right=flight&&o.highlight!=null?326:378,top=multiple||scatter||flight?86:68,bottom=231;
      const dw=(right-left)/Math.max(1,all-(columns?0:1));
      const lo=o.min??Math.min(0,...values),hi0=o.max??Math.max(0,...values,o.plan??0);
      const hi=hi0>lo?hi0:lo+1;
      const y=v=>bottom-(bottom-top)*bounded((v-lo)/(hi-lo),0,1);
      const x=i=>all===1?(left+right)/2:left+(i+(columns?.5:0))*dw;
      const baseline=y(0);
      let axisValues=[lo,(lo+hi)/2,hi];
      if(o.grid===false)axisValues=[lo,hi];
      if(o.grid===true)axisValues=Array.from({length:6},(_,i)=>lo+i*(hi-lo)/5);
      if(lo<0&&hi>0)axisValues=axisValues.filter(v=>v===lo||v===hi||Math.abs(y(v)-baseline)>17).concat([0]).filter((v,i,a)=>a.indexOf(v)===i);
      axisValues.forEach(value=>{
        art+=line(left,y(value),right,y(value),value===0?quiet:hair,1,value===0?'':'3 3')+end(left-8,y(value)+4,val(Math.round(value*1000)/1000),51,13,dim);
      });
      if(scatter){
        const groups=Array.from(new Set(rows.map(a=>a[2]).filter(x=>x!=null)));
        const min=o.xMin??Math.min(...rows.map(r=>r[0])),max=o.xMax??Math.max(...rows.map(r=>r[0]));
        const xx=a=>left+6+(max===min?.5:(a-min)/(max-min))*(right-left-12);
        art+=txt(10,65,o.y||'Y',142,14,dim)+center((left+right)/2,263,o.x||'X',213,14,dim);
        art+=txt(left,251,fmt(min),52,13,dim)+end(right,251,fmt(max),52,13,dim);
        const hue=[accent,warn,second];
        groups.forEach((g,j)=>{
          const at=154+81*j;
          art+=j===1?box(at,55,10,10,warn,0):circ(at+5,60,5,hue[j%3]);
          art+=txt(at+14,65,g,62,13,dim);
        });
        rows.forEach(([a,b,label],i)=>{
          const cx=xx(a),cy=y(b),r=(focus(i)?8:5.4)*stagger(i);
          const j=Math.max(0,groups.indexOf(label));
          const col=hue[j%3];
          art+=j%3===0?circ(cx,cy,r,col,paper,1):j%3===1?box(cx-r,cy-r,2*r,2*r,col,1,'stroke="'+paper+'"'):`<path d="M${cx} ${cy-r*1.3}l${r*1.25} ${r*2.15}h${-r*2.5}Z" fill="${col}" stroke="${paper}"/>`;
        });
      }else{
        if(multiple)art+=legend();
        ticks.forEach((label,i)=>{
          const at=x(i);
          art+=center(at,254,label,Math.min(dw-3,2*Math.min(at-4,396-at)),14,focus(i)&&!flight?accent:dim);
        });
        if(o.plan!=null)art+=line(left,y(o.plan),right,y(o.plan),warn,1.8,'6 4');
        if(columns)rows.forEach(([label,v],i)=>{
          const w=dw*(kind==='hist'?.985:.68),cx=x(i);
          if(v==null){art+=center(cx,bottom-10,'?',dw-2,15,warn);return}
          const yy=baseline+(y(v)-baseline)*stagger(i);
          art+=box(cx-w/2,Math.min(yy,baseline),w,Math.max(1,Math.abs(yy-baseline)),tone(i,v<0?apricot:teal),kind==='hist'?0:2);
          if(!o.hide)art+=center(cx,v>=0?y(v)-5:Math.min(bottom+11,y(v)+13),fmt(v),dw-2,13,ink);
        });
        else {
          const series=flight?rows.map(r=>r.slice(1)):[rows.map(r=>r[1])];
          if(multiple)series.push(rows.map(r=>r[2]));
          if(flight){
            const hiId=o.highlight, high=series[hiId];
            if(high){
              const peak=Math.max(...high);
              art+=txt(12,65,rows[hiId][0]+' · максимум '+val(peak),235,15,accent,'start',650);
            }else art+=txt(12,65,count+' рядов',155,14,dim);
            if(o.plan!=null)art+=end(388,65,'План '+val(o.plan),128,14,warn);
          }
          const seq=series.map((_,i)=>i).sort((a,b)=>Number(focus(a))-Number(focus(b)));
          seq.forEach(j=>{
            let last=null;
            const col=flight?(Number.isInteger(o.highlight)?focus(j)?accent:'#60728e':cv(colors[j%colors.length])):j?second:accent;
            series[j].forEach((v,i)=>{
              if(v==null){last=null;return}
              const cx=x(i),cy=y(v),u=bounded(all*p-i,0,1);
              if(last&&u>0)art+=line(last[0],last[1],last[0]+u*(cx-last[0]),last[1]+u*(cy-last[1]),col,(flight&&!focus(j))?1.7:2.9,j&&multiple?'6 3':'');
              if(u>.1){
                const r=(flight&&!focus(j)?1.8:4.7)*u;
                art+=j&&multiple?box(cx-r,cy-r,2*r,2*r,col,1):circ(cx,cy,r,focus(i)&&!flight?warn:col,paper,1);
              }
              last=[cx,cy];
            });
            if(flight&&focus(j)&&last)art+=txt(right+10,last[1]+4,rows[j][0],56,13,accent,'start',650);
          });
        }
      }
    }else throw new Error('Вид рисунка '+kind);
    const alt=[head,foot,...(o.hide?[]:rows.map(r=>r.map(fmt).join(' ')))].join('. ');
    const title=lines(10,29,head,380,19,ink,'start',670);
    const footer=box(7,279,386,55,panel,9)+box(7,291,3,31,accent,1)+lines(22,312,foot,357,15,ink,'start',560);
    return `<svg role="img" aria-label="${esc(alt)}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 340">${special}${title}${art}${footer}</svg>`;
  }

function dataTable([kind,title,rows,foot,o={}]) {
    const keys={timeline:['Время','Событие'],scatter:[o.x||'X',o.y||'Y','Группа'],star:['Таблица','Поля'],flow:['Шаг','Условие или итог'],interval:['Группа','От','До','Оценка'],lines:['Ряд',...(o.labels||[])]};
    const hasHeader=['matrix','table'].includes(kind);
    const header=hasHeader?rows[0]:keys[kind]||['Строка',...(o.names||['Значение'])];
    const make=items=>items.map((a,i)=>'<tr>'+a.map((v,j)=>{
      const tag=(i===0||j===0)?'th':'td';
      return '<'+tag+(i===0?' scope="col"':j===0?' scope="row"':'')+'>'+esc(fmt(v))+'</'+tag+'>';
    }).join('')+'</tr>').join('');
    const headings=Array.from({length:Math.max(...rows.map(r=>r.length))},(_,i)=>header[i]??('Значение '+i));
    return `<div class="tbl bvc-source" tabindex="0"><table><caption>${esc(title)}${o.unit?' · '+esc(o.unit):''}</caption>${make([headings,...rows.slice(hasHeader?1:0)])}</table></div>`;
  }
  function mountScene(root,api,frames,uid){
    root.classList.add('bvc-scene');
    let key='';
    return {render(k,time){
      const f=api.reduced()?1:1-Math.pow(1-Math.min(1,time*1.72),3);
      const label=k+'-'+Math.round(f*60);
      if(label===key)return;
      key=label;
      root.innerHTML=plot(frames[k],f,uid+'-s',true);
    }};
  }
  function mount(box,api,data,uid) {
    const {title,hint,axes,states,extra}=data;
    const defaults=axes.map(()=>0);
    let at=defaults.slice(), pinned=null, now=0;
    const buttons=axes.map(([label,opts],j)=>{
      const group=opts.map((a,i)=>`<button type="button" class="bvc-choice" data-axis="${j}" data-opt="${i}" aria-pressed="false">${esc(a)}</button>`).join('');
      return `<div class="bvc-row" role="group" aria-label="${esc(label)}"><b>${esc(label)}</b><div>${group}</div></div>`;
    }).join('');
    const pad=extra?.prompt?`<div class="bvc-pad"><label>${esc(extra.prompt)}<textarea rows="3" maxlength="1800" placeholder="${esc(extra.placeholder||'Запишите свой вариант')}"></textarea></label><details><summary>Сравнить с примером</summary><p>${esc(extra.sample||'')}</p></details></div>`:'';
    box.classList.add('bvc');
    box.innerHTML=`<div class="block-hd"><span class="t">${esc(title)} <i>опыт</i></span><button type="button" class="btn ghost small" data-reset>Сбросить</button></div>
      <div class="bvc-area"><p class="bvc-hint">${esc(hint)}</p>${buttons}
        <div class="bvc-grid"><div class="bvc-figure"></div><div class="bvc-meta" aria-live="polite" aria-atomic="true"><div class="bvc-key"></div><p></p></div></div>
        <div class="bvc-bottom"><button type="button" class="bvc-pin btn ghost small" aria-pressed="false">Запомнить вариант</button><details class="bvc-detail"><summary>Данные рисунка</summary><div></div></details></div>
        <div class="bvc-saved" hidden></div>${pad}</div>`;
    const $=s=>box.querySelector(s),fig=$('.bvc-figure'),blurb=$('.bvc-meta p'),note=$('.bvc-key'),pin=$('.bvc-pin'),save=$('.bvc-saved'),detail=$('.bvc-detail');
    const caption=a=>a.map((i,n)=>axes[n][0]+' — '+axes[n][1][i]).join(' · ');
    function show(){
      now=at.reduce((n,i,j)=>n*axes[j][1].length+i,0);
      const [chart,key,answer]=states[now];
      box.dataset.current=String(now);
      for(const b of box.querySelectorAll('.bvc-choice'))b.setAttribute('aria-pressed',String(at[+b.dataset.axis]===+b.dataset.opt));
      fig.innerHTML=plot(chart,1,uid);
      note.textContent=key;
      blurb.textContent=answer;
      detail.hidden=!!chart[4]?.hide;
      detail.querySelector('div').innerHTML=detail.hidden?'':dataTable(chart);
      pin.setAttribute('aria-pressed',String(pinned!==null));
      pin.textContent=pinned?'Убрать сравнение':'Запомнить вариант';
      save.hidden=!pinned;
      if(!pinned)save.innerHTML='';
      else{
        const [v,s]=states[pinned.n];
        save.innerHTML=`<b>Сохранённый вариант</b><div class="bvc-grid"><div class="bvc-figure">${plot(v,1,uid+'-previous')}</div><div class="bvc-meta"><div class="bvc-key">${esc(s)}</div><p>${esc(caption(pinned.a))}</p><button type="button" data-restore class="btn ghost small">Вернуть настройки</button></div></div>`;
      }
    }
    box.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-axis'))at[+b.dataset.axis]=+b.dataset.opt;
      else if(b.hasAttribute('data-reset')){
        at=defaults.slice();pinned=null;
        box.querySelectorAll('details').forEach(el=>el.open=false);
        if($('textarea'))$('textarea').value='';
      }else if(b===pin)pinned=pinned?null:{n:now,a:at.slice()};
      else if(b.hasAttribute('data-restore')&&pinned){at=pinned.a.slice();pinned=null;pin.focus({preventScroll:true});}
      else return;
      show();
    });
    show();
    return {describe:()=>title+'. '+caption(at)+'. '+note.textContent+'. '+blurb.textContent+(pinned?' Сохранено для сравнения '+caption(pinned.a)+'.':'')};
  }
  return {mountScene,mount};
})();
