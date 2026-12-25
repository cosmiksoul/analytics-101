/* Рисунок строится на сетке раскрытого разворота в координатах u, v. */
function book(dark) {
  const N=64, M=38;
  const colors = dark ? {
    cover:['#6d87fe','#465af5','#162688'], front:['#6882b7','#d6e4ff','#486392','#27345e'],
    side:['#b8cff6','#5577ac','#2f4078'], paper:['#c6daff','#92b5ed','#345085'],
    page:['#385581','#deeaff','#8aa9dc'], crease:'#273965', rule:'#5379bd', drafting:'#5377a7',
    floor:['#b5cdf5','#bbdaff','#77ddff','#179edd','#2e50e3','#263199'],
    net:['#748abd','#3464d9','#103cb2','#1942be','#50dffa','#d5fff3'],
    edge:'#172eb4', signal:'#ff694c', marker:'#ff7659', shade:'#030924'
  } : {
    cover:['#6385ff','#344df7','#1223ad'],front:['#e4ebff','#ffffff','#cbd8f7','#7189c4'],
    side:['#e1e9ff','#a8beee','#6d87c3'],paper:['#f8faff','#ffffff','#97afe6'],
    page:['#a4bced','#ffffff','#e5edfc'],crease:'#809be5',rule:'#90aee9',drafting:'#95abdc',
    floor:['#f8fbff','#e1efff','#7addf4','#4c8dfd','#304cef','#2631c2'],
    net:['#6282e1','#3363da','#1852dd','#1227b0','#78e6ff','#b2f6ff'],
    edge:'#213fca',signal:'#ff5935',marker:'#ff5839',shade:'#274582'
  };
  const n=x=>Math.round(x*100)/100;
  const seq=(len,f)=>Array.from({length:len},(_,i)=>f(i));
  const xy=p=>p.map(n).join(',');
  const lines=arr=>'M'+arr.map(xy).join('L');
  const path=(d,fill='none',stroke='none',w=1,attr='')=>'<'+'path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+attr+'/>';
  const stroke=(points,c,w,opt)=>path(lines(points),'none',c,w,opt);
  const grad=(id,ct,coords='')=>'<linearGradient id="'+id+'" '+coords+'>'+ct.map((color,i)=>'<stop offset="'+(i/(ct.length-1))+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
  const fill=id=>'url(#bk-'+id+')';
  let s='<svg viewBox="0 0 640 430" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">';
  s+='<defs>'+grad('bk-cover',colors.cover,'x1="0" x2="0.85" y1="0" y2="1"')+grad('bk-front',colors.front,'x1="0" x2="0" y1="0" y2="1"')+grad('bk-side',colors.side,'x1="0" x2="0" y1="0" y2="1"')
    +grad('bk-left',colors.paper,'x1="0" x2="1" y1="0.46" y2="0.90"')+grad('bk-right',colors.page,'x1="0" x2="1" y1="0.17" y2="0.52"')
    +grad('bk-ground',colors.floor,'gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="291" y2="44"')+grad('bk-net',colors.net,'gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="319" y2="35"')
    +'<filter id="bk-shadow" x="-.5" y="-.8" width="2.2" height="2.8"><feGaussianBlur stdDeviation="13"/></filter><filter id="bk-small"><feGaussianBlur stdDeviation="3"/></filter>'
    +'<pattern id="bk-dots" x="4" y="6" patternUnits="userSpaceOnUse" width="17" height="17"><circle cx=".9" cy=".9" r=".92" fill="'+colors.drafting+'"/></pattern><radialGradient id="bk-vignette"><stop offset=".54" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient><mask id="bk-trim"><rect width="640" height="428" fill="url(#bk-vignette)"/></mask></defs>';
  s+='<rect x="3" y="5" width="632" height="415" fill="url(#bk-dots)" mask="url(#bk-trim)" opacity=".55"/>';
  const P=(u,v,z=0)=>[319+201*u-85*v,257+47*u+80*v-z];
  const lift=u=>10*Math.abs(u)+24*Math.pow(Math.sin(Math.abs(u)*Math.PI*.86),.70);
  const page=(u,v,h=0,flat=0)=>P(u,v,h+lift(u)*(1-flat));
  const edge=(sign,v,h=0,flat=0,width=1)=>seq(53,i=>page(sign*width*i/52,v,h,flat));
  const leaf=(h=0,flat=0,width=1,depth=1)=>[...edge(-1,-depth,h,flat,width).reverse(),...edge(1,-depth,h,flat,width),...edge(1,depth,h,flat,width).reverse(),...edge(-1,depth,h,flat,width)];
  const cover=(h)=>lines(leaf(h,.76,1.027,1.045))+'Z';
  s+=path(cover(-38),colors.shade,'none',1,'filter="url(#bk-shadow)" opacity="'+(dark?.8:.24)+'" transform="translate(2 5)"');
  s+=path(cover(-32),'#182d91',colors.cover[2],4);
  s+=path(cover(-27),fill('cover'),colors.cover[1],3);
  s+=stroke([...edge(-1,1.045,-26,.76,1.026).reverse(),...edge(1,1.045,-26,.76,1.026)],'#b9dbff',1.25,'opacity=".68"');
  // Видимые торцы блока и отдельные листы.
  for(const sign of [-1,1]){
    const face=[...edge(sign,1,-1,.03),...edge(sign,1,-25,.78,.994).reverse()];
    s+=path(lines(face)+'Z',fill('front'),colors.crease,.7);
    if(sign===1){
      s+=path(lines([page(1,-1),page(1,1),page(.994,1,-25,.78),page(.994,-1,-25,.78)])+'Z',fill('side'),colors.crease,.75);
    }
    for(let i=1;i<=12;i++){
      const d=i*1.94,f=i*.063;
      const h=edge(sign,1,-d,f,1-.006*i/12);
      const c=i%3===0?colors.crease:colors.front[1];
      s+=stroke(h,c,i%3===0?.85:1.04,'opacity=".84"');
      if(sign===1)s+=stroke([h.at(-1),page(1-.006*i/12,-1,-d,f)],i%2===0?colors.crease:colors.front[1],.76,'opacity=".8"');
    }
    for(const i of [3,2,1]){
      s+=path(lines([...edge(sign,-1,-1.7*i,.044*i,1+.005*i),...edge(sign,1,-1.7*i,.044*i,1+.005*i).reverse()])+'Z',colors.paper[0],colors.crease,.78);
    }
  }
  // Ляссе.
  const a=page(-.32,1,-9,.19), b=page(-.207,1,-9,.19);
  s+=path('M'+xy(a)+' Q'+xy([a[0]+4,a[1]+13])+' '+xy([a[0]-27,a[1]+51])+'l15,-4 8,12 Q'+xy([b[0]+4,b[1]+12])+' '+xy(b)+'Z',colors.signal);
  s+=stroke([[a[0]+4,a[1]+3],[a[0]+2,a[1]+15],[a[0]-16,a[1]+40]],'#ffad7b',1.1,'opacity=".85"');
  for(const sign of [-1,1]){
    s+=path(lines([...edge(sign,-1),...edge(sign,1).reverse()])+'Z',fill(sign===1?'right':'left'),colors.crease,.85);
  }
  s+=stroke([page(0,-1),page(0,1)],colors.crease,1.5);
  for(let i=0;i<19;i++){
    const u=(i-9)/10;
    s+=stroke([page(u,-.915),page(u,.914)],colors.rule,.7,'opacity=".46"');
    if(u!==0)s+=stroke([page(u,.955),page(u,.923)],colors.rule,1);
  }
  for(let i=0;i<=12;i++){
    const v=(i-6)*.144;
    s+=stroke([...edge(-1,v,.1,0,.948).reverse(),...edge(1,v,.1,0,.948)],colors.rule,.64,'opacity=".47"');
    s+=stroke([page(.95,v),page(.98,v)],colors.rule,1);
  }
  // Сетка поверхности. Гладкое смешение трёх пиков с плоскостью листа.
  const bell=(u,v,x,y,sx,sy)=>Math.exp(-.5*(((u-x)/sx)**2+((v-y)/sy)**2));
  function graph(u,v) {
    const z=185*bell(u,v,.30,-.24,.236,.361)+103*bell(u,v,-.485,.06,.215,.34)
       +51*bell(u,v,.663,.395,.201,.248)+41*bell(u,v,-.13,-.54,.195,.255);
    const trim=Math.max(0,Math.min(1,(.865-Math.abs(u))*6,(.835-Math.abs(v))*5));
    const t=trim*trim*(3-2*trim);
    return P(u,v,lift(u)*(1-t)+(30+z)*t+.8);
  }
  const X=j=>.864*(2*j/N-1), Y=i=>.832*(2*i/M-1);
  const row=i=>seq(N+1,j=>graph(X(j),Y(i)));
  let prev=row(0);
  s+='<g>';
  for (let i=1;i<=M;i++){
    const front=row(i);
    const poly=lines([...prev,...front.slice().reverse()])+'Z';
    s+=path(poly,fill('ground'),fill('ground'),.8);
    s+=stroke(prev,fill('net'),1.08);
    let cross='';
    for(let j=0;j<=N;j++)cross+=lines([prev[j],front[j]]);
    s+=path(cross,'none',fill('net'),.84);
    prev=front;
  }
  s+=stroke(prev,fill('net'),.86)+'</g>';
  // Три репера с вертикальными проекциями.
  const marks=[[.298,-.22],[-.486,.08],[.677,.094]];
  for(const [u,v] of marks){
    const p=graph(u,v), q=page(u,v,1);
    s+=stroke([p,q],dark?'#fafaff':'#1f30a0',1.1,'stroke-dasharray="3 4" opacity=".8"');
    s+='<circle cx="'+n(q[0])+'" cy="'+n(q[1])+'" r="3" fill="#192b8c" stroke="#fff" stroke-width="1"/>';
    s+='<circle cx="'+n(p[0])+'" cy="'+n(p[1])+'" r="6.8" fill="'+colors.marker+'" stroke="#fff" stroke-width="2.6"/>';
  }
  return s+'</svg>';
}
