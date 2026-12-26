window.CourseUI.plate=(kind,uid)=>{
 const id='v'+uid;
 const g=(v)=>'url(#'+id+v+')';
 const ink='#294bda',c='#3153ed',blue='#6cb3ff',signal='#ff6540',white='#fff';
 const path=(d,f='none',s='none',w=1.5,extra='')=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${extra}/>`;
 const dot=(x,y,r,f,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
 const grid=(id,colors)=>`<linearGradient id="${id}" x1="0" x2="0.5" y1="0" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
 const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 let s=`<svg aria-hidden="true" viewBox="0 0 240 154" stroke-linecap="round" stroke-linejoin="round"><defs>
 ${grid(id+'c',['#71befe','#426aff','#1934be'])+grid(id+'a',['#ffffff','#edf4ff','#abc6ff'])+grid(id+'b',['#c7e3ff','#81adfb','#466cf0'])+grid(id+'o',['#ffab69','#ff6737','#ed3820'])}
 <pattern id="${id}p" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#8095e7"/></pattern>
 </defs><rect x="14" y="9" width="209" height="122" fill="${g('p')}" opacity=".28" rx="38"/>`;
 const iso=(x,y,h,w=18,d=8,col='c')=>path(`M${x-w} ${y-h}l${w} ${-d} ${w} ${d}v${h}l-${w} ${d}-${w}-${d}Z`,g(col),ink,.9)
    +path(`M${x-w} ${y-h}l${w} ${-d} ${w} ${d}-${w} ${d}Z`,col==='c'?'#86c2ff':'#effaff',white,.8)
    +path(`M${x} ${y-h+d}l${w} -${d}v${h}l-${w} ${d}Z`,'#1634c0','none',0,'opacity=".42"');
 const plane=(x,y)=>`<g transform="translate(${x} ${y})">`+path('M-97 0L-10 -38 97 -6 15 37Z','#6682ef','none',1,'opacity=".14"')+'</g>';
 s+=plane(121,107);
 if(kind==='map'){
   const edges=[[46,65,112,37],[112,37,177,71],[46,65,91,104],[91,104,177,71],[46,65,138,69],[138,69,177,71],[112,37,138,69],[91,104,138,69],[138,69,177,111],[177,71,177,111]];
   for(const [a,b,x,y] of edges){
     const line='M'+a+' '+b+'L'+x+' '+y;
     s+=path(line,'none',white,6)+path(line,'none',ink,2.1);
   }
   s+=iso(46,70,19,21,10)+iso(112,42,19,22,10,'b')+iso(177,76,19,23,11)+iso(138,76,27,24,12,'b')+iso(91,111,19,21,10)+iso(177,118,19,22,11,'b');
   s+=dot(138,44,17,g('o'),white,2.6)+path('M130 44l6 6 11-13','none',white,3);
 }else if(kind==='ltv'){
   s+=times(5,i=>iso(56+32*i,119-i*3,[14,35,51,62,70][i],13,7,i>1?'c':'b'));
   s+=path('M28 66L210 49','none',white,5)+path('M28 66L210 49','none',signal,2.4,'stroke-dasharray="5 6"');
   s+=path('M48 98 Q96 30 190 22','none',white,7)+path('M48 98 Q96 30 190 22','none',ink,3.5);
   s+=dot(85,62,7,g('o'),white,2)+dot(190,22,6,ink,white,2);
 }else if(kind==='sql'){
   const oval=(x,y,w,h,fill,stroke=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"/>';
   for(let j=2;j>=0;j--){
     const y=31+26*j;
     s+=path('M38 '+y+'v22a52 18 0 0 0 104 0v-22Z',g('c'),ink,1)
       +oval(90,y,52,18,g('b'))+dot(57,y+19,2.5,white)+dot(66,y+21,2.5,white);
   }
   s+=oval(90,31,42,13,g('a'),white)+path('M105 69 191 46 191 54 105 78Z',g('b'),ink,1);
   s+=path('M104 71 195 47 201 51V113L111 139 104 134Z','#112d9d',ink,1)+path('M104 71 195 47V109L104 134Z',g('c'),ink,1);
   s+=path('M105 83 195 59','none',white,1)+dot(112,75,1.8,white)+dot(118,73.5,1.8,white)+dot(124,72,1.8,white);
   s+=path('M118 92l9 5-9 10 M135 105l15-4 M118 119l56-15','none',white,3.8);
   s+=dot(192,106,20,g('o'),white,2.5)+path('M187 97v18l13-9Z',white,white,1);
 }else if(kind==='review'){
   s+=path('M54 26 145 12 171 31V123L80 140 54 113Z',g('c'),ink,1)+path('M62 36 151 21 180 38 181 121 88 140Z',g('b'),ink,1);
   s+=path('M82 48 177 29V121L82 140Z',g('a'),ink,1);
   s+=times(3,q=>path('M97 '+(68+22*q)+'l5 4 9-12 M118 '+(65+22*q)+'l40-8','none',q===1?signal:ink,3));
   s+=path('M70 101C33 93 23 43 70 28 M56 21 72 27 64 42','none',white,11)+path('M70 101C33 93 23 43 70 28 M56 21 72 27 64 42','none',c,7);
   s+=dot(177,100,26,g('o'),white,2)+path('M177 85V101L189 106','none',white,4);
 }else if(kind==='paths'){
   s+=path('M19 54 84 78 143 50 221 74 221 86 158 130 78 143 19 109Z','#334dcb');
   const panels=['M19 54 82 73 79 142 19 105Z','M82 73 147 40 158 128 79 142Z','M147 40 221 68 221 83 158 128Z'];
   s+=path(panels[0],g('b'),ink,1)+path(panels[1],g('a'),ink,1)+path(panels[2],g('b'),ink,1);
   s+=times(7,i=>path(`M20 ${59+7*i} L81 ${78+9*i} ${148+i*1.35} ${46+12*i} ${219} ${69+i*2}`,'none',ink,.65,'opacity=".5"'));
   s+=times(6,i=>path(`M${26+i*10} ${57+i*3} L${26+i*10} ${109+i*6}M${89+i*10} ${70-5*i} L${89+i*12} ${138-i*2}M${156+i*11} ${44+4*i} L${165+i*10} ${121-i*7}`,'none',ink,.6,'opacity=".45"'));
   const route='M39 87C60 66 66 139 102 103S91 68 116 66 135 118 174 93L194 78';
   s+=path(route,'none',white,7)+path(route,'none',c,3.8)+dot(39,87,6,c,white,2)+dot(102,103,5,c,white,2)+dot(194,78,6,ink,white,2)
     +path('M116 66C116 66 96 44 96 31A20 20 0 1 1 136 31C136 44 116 66 116 66Z',g('o'),'#e1471e',.9)+dot(116,31,7,white);
 }else if(kind==='notebook'){
   s+=path('M42 40 127 17 194 74V106L111 142 42 100Z',g('c'),ink,2);
   s+=path('M42 35 128 12 194 73V95L111 133 42 89Z',g('a'),ink,1.5);
   s+=path('M42 35 128 12 194 73 111 111Z',g('a'),ink,2);
   s+=path('M111 111V131M47 58l64 63 77-37M47 72l64 54 77-35','none','#85adf1',1.5);
   s+=times(5,i=>path(`M${51+i*15} ${46-i*4}q-11-18 0-22q5-2 8 4`,'none',ink,4));
   s+=iso(105,71,16,10,5,'c')+iso(130,61,24,10,5,'c')+iso(155,51,39,10,5,'o');
   s+=path('M68 113 158 89 173 98 85 127 58 124Z',g('o'),ink)+path('M58 124 73 112 85 127Z',white,ink,1);
 }else if(kind==='practice'){
   s+=path('M27 89 136 57 220 92V99L122 139 27 99Z',g('c'),ink)+path('M27 89 136 56 220 92 122 131Z',g('a'),ink,1);
   s+=path('M38 81V23Q38 16 45 18L146 44Q154 46 154 52V120L45 90Q38 88 38 81Z','#1733a6',ink,2);
   s+=path('M32 79V27Q32 17 42 21L143 47Q148 48 148 56V119L41 91Q32 89 32 79Z',g('c'),ink,1);
   s+=path('M33 36 148 65','none','#bfd9ff',1)+dot(41,30,2,white)+dot(48,32,2,white)+dot(55,34,2,white);
   s+=path('M50 51 59 61 49 67 M67 72l18 5','none',white,4)+path('M50 79 119 97','none','#8befff',2);
   s+=iso(183,94,58,18,8,'a')+iso(158,105,38,18,8,'c')+iso(133,116,22);
   s+=path('M122 77 147 61 163 66 198 21M182 23 198 21 198 37','none',white,7)+path('M122 77 147 61 163 66 198 21M182 23 198 21 198 37','none',signal,4);
 }else if(kind==='personal'){
   s+=path('M38 94V36L148 15 164 30V104L57 125Z',g('c'),ink,1)+path('M29 91V39L140 18V96L29 117Z',g('a'),ink,1);
   s+=path('M34 102V45L134 26V89Z',g('c'),ink,1)+times(4,i=>path(`M42 ${52+10*i}l84-15`,'none','#a0eaff',.65));
   s+=path('M44 88 61 70 73 76 90 53 102 56 122 38','none',white,3)+dot(90,53,4,signal,white,1.3);
   s+=path('M29 117 141 95 188 112 78 139 29 123Z',g('b'),ink,1)+path('M29 117 138 94 188 111 78 135Z',g('a'),ink,1);
   s+=times(3,i=>path(`M${56+i*8} ${115+i*3}l71 -15`,'none','#6389f0',1.6));
   s+=path('M137 63 185 50 194 57V121L148 137 138 130Z',g('c'),ink)+path('M132 64 180 52V119L132 135Z',g('a'),ink,1);
   s+=path('M138 72 175 62V111L138 123Z',g('b'),ink,.85)+dot(156,122,1.7,ink);
   s+=dot(178,58,24,g('o'),'#fff',3)+path('M166 58 174 66 190 49','none',white,4.5);
 }else{
   s+=path('M33 54 69 43 90 53 177 29V102L83 134 33 120Z',g('c'),ink);
   s+=path('M52 59 167 19 191 80 74 126Z',g('a'),ink)+path('M62 50 165 27 180 88 78 125Z',g('b'),ink);
   s+=path('M53 72 189 42 184 112 75 136 33 120Z',g('c'),ink)+path('M33 84 131 68 145 79 194 67 178 122 75 139Z',g('b'),ink);
   s+=dot(162,81,32,'#d7f0ff',ink,5)+dot(162,81,28,'#ddf3ff',white,3)+path('M186 103 211 128','none',ink,11)+path('M187 103 211 127','none',signal,8);
   s+=path('M144 89 156 78 165 82 179 69','none',ink,2.4)+dot(165,82,4,signal,white,1);
 }
 return s+'</svg>';
};
