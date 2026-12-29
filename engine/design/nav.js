(()=>{
const icons={
  moon:'M21 13A9 9 0 1 1 11 3a7.1 7.1 0 0 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.5 21c.1-4.1 3.2-6 7.5-6s7.4 1.9 7.5 6',
  right:'M4 12h16m-7-7 7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7',down:'m6 9 6 6 6-6',
  out:'M5 19 19 5M6 5h13v13',menu:'M3 5.5h18M3 12h18M3 18.5h18',close:'m5 5 14 14M19 5 5 19',plus:'M4 12h16M12 4v16',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5.2 5.2',
  options:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  route:'M7 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM22 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM7 18.5h10a3.25 3.25 0 0 0 0-6.5H7a3.25 3.25 0 0 1 0-6.5h10',
  book:'M12 6C8.5 4 5 4 2 4v14c3 0 6.5 0 10 2 3.5-2 7-2 10-2V4c-3 0-6.5 0-10 2Zm0 0v14',
  map:'M2.5 5 9 3l6 2 6.5-2v16L15 21l-6-2-6.5 2ZM9 3v16m6-14v16',
  ltv:'M3 4v16h18M6 15l5-6 4 3 6-8m-6 0h6v6',sql:'m4 5 7 7-7 7m9-1h7',refresh:'M3 11a9 9 0 1 1 1 5M3 5v6h6m.3 1.8 2.2 2.2 4-5',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
  cases:'M3 5h6l2 3h10v12H3Z M3 11h18',saved:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z',
  move:'M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4',check:'m4 12 5 5L20 6',
  medal:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM8 15 6 22l6-3 6 3-2-7M10 9l2 2 3-4',
  about:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7.5v.1'
};
const icon=id=>`<svg aria-hidden="true" class="ico i-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
let seq=0;
function volume(key){
  const k=['da','bi','de','ml','ai','team'].indexOf(key);
  if(k<0)return '';
  const gradient='course-book-'+(++seq);
  const [base,a,b]=[['#1b329c','#5875fe','#294ae5'],['#006054','#15bfab','#008a7c'],['#93341c','#ff8458','#e75227'],['#5222af','#af84f9','#7447dd'],['#04588a','#56c5f7','#007ebf'],['#832353','#ec659b','#ba205e']][k];
  const art=[
    '<path d="M17 47V38m6 9V30m6 17V34m6 13V23m6 24V15" stroke-width="3.4"/><path d="m15 31 8-8 6 3 12-17" stroke-width="1.45" opacity=".8"/>',
    '<path d="M30 13a15 15 0 1 0 15 15H30Z" fill="#ffffff1f" stroke-width="2.3"/><path d="M34 10v14h14a15 15 0 0 0-14-14Z" fill="white" stroke-width=".8"/><path d="M30 28 20 39" stroke-width="2"/>',
    '<ellipse cx="30" cy="16" rx="14" ry="5"/><path d="M16 16v22c0 6.6 28 6.6 28 0V16m-28 7c0 6.6 28 6.6 28 0m-28 7c0 6.6 28 6.6 28 0"/>',
    '<path d="m14 43 32-32" stroke-width="2.5"/>'+[[17,31],[22,21],[28,22],[40,31],[34,41],[26,35],[35,14],[43,23]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff" stroke="none"/>`).join(''),
    '<path d="M16 16 31 10l13 15-13 17-15-6ZM16 16l15 26V10L16 36l28-11Z" opacity=".9" stroke-width="1.5"/>'+[[16,16],[31,10],[44,25],[31,42],[16,36]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.9" fill="#fff" stroke="none"/>`).join(''),
    '<circle cx="23" cy="21" r="6"/><circle cx="38" cy="19" r="5"/><path d="M12 43v-4a11 11 0 0 1 22 0v4zM36 29a9 9 0 0 1 11 9v3h-9" stroke-width="2.6"/>'
  ][k];
  return `<svg class="mini" viewBox="0 0 66 78" aria-hidden="true">
  <defs><linearGradient id="${gradient}" x2=".15" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <g transform="translate(5 10) skewY(-8)">
    <path d="M8 2H56V67H8Q2 67 2 60V9Q2 2 8 2" fill="${base}"/>
    <path d="M5 56h47v9H6q-8-4-1-9" fill="#fbfcff" stroke="${base}" stroke-width="1.2"/>
    <path d="M7 61h45M7 63.2h45" stroke="#bcc9e3" stroke-width=".75"/>
    <path d="M8 0H55V59H8q-5 0-6 4V6q0-6 6-6" fill="url(#${gradient})"/>
    <path d="M8 0V59M5 2v58" stroke="${base}" stroke-width="1.5" opacity=".45"/>
    <path d="M10 1v56" stroke="white" opacity=".28"/>
    <g transform="translate(2 2)" stroke-linejoin="round" stroke-linecap="round" stroke="#fff" fill="none" stroke-width="2">${art}</g>
    <path d="M39 62h7v10l-3.5-3-3.5 3Z" fill="${k===2?'#253ac8':'#ff623a'}"/>
  </g></svg>`;
}

window.CourseUI={icon,volume};
})();
customElements.define('course-nav',class extends HTMLElement{
 connectedCallback(){
   if(this.shadowRoot)return;
   const shadow=this.attachShadow({mode:'open'}), page=document.body.dataset.screen, personal=page==='personal', home=page==='home';
   const lesson=page==='lesson',program=lesson||page==='guide'||page==='course';
   const practice=['cases','sql','ltv','practice'].includes(page);
   const i=window.CourseUI.icon;
   const navLink=(to,label,active)=>`<a href="${to}" ${active?'aria-current="page"':''}>${label}</a>`;
   const links=items=>items.map(([a,b,c])=>navLink(a,i(c)+b,page+'.html'===a)).join('');
   const prog=(home?'':'index.html')+'#program',about=(home?'':'index.html')+'#faq';
   const guide=['start.html','Как устроен учебник','book'];
   const map=['map.html','Карта знаний','map'];
   const learner=[
     ['personal.html#overview','Обзор обучения','user'],['personal.html#marks','Закладки','saved'],
     ['personal.html#notes','Заметки','book'],['personal.html#badges','Награды','medal'],
     ['review.html','Повторение','refresh'],['index.html#progress','Перенос прогресса','move']
   ];
   const practiceList=[
     ['practice.html','Вся практика','list'],['practice.html#catalog','Задания к урокам','book'],
     ['sql.html','SQL в Warpbook','sql'],['ltv.html','Калькулятор LTV','ltv'],
     ['cases.html','Сквозные кейсы','cases'],['practice.html#investigations','Исследования','search']
   ];
   const help=[
     ['notebooks.html','Как учиться с ИИ','book'],['outcomes.html','Чему учит курс','check'],
     [about,'О курсе','about'],['survey.html','Опрос об учебнике','list']
   ];
   const reference=['start','notebooks','outcomes','survey'].includes(page);
   // On a phone the title is a shortcut. Its neighbouring button shows the other destinations.
   const group=(id,url,label,icon,items,active)=>`<div class="group">
     <div class="group-head">${navLink(url,i(icon)+label,active)}
       <button aria-controls="${id}" aria-label="Разделы «${label}»" aria-expanded="false">${i('down')}</button>
     </div>
     <div class="group-items" id="${id}" hidden>${links(items)}</div></div>`;
   shadow.innerHTML=`<style>
   :host{display:block;color:var(--ink);font:500 15px/1.35 "Onest Variable",system-ui,sans-serif;letter-spacing:-.015em;position:relative;z-index:48}
   *{box-sizing:border-box}[hidden]{display:none!important}
   header{background:var(--bg);box-shadow:0 1px var(--rule)}
   .line{height:var(--bar);margin:auto;width:min(var(--container),100% - var(--gutter)*2);display:flex;align-items:center;gap:clamp(35px,5.2vw,86px)}
   a,button,.brand,nav,.right,.profile,.more{display:flex;align-items:center;gap:9px}
   a,button{cursor:pointer;min-height:44px;background:transparent;border:none;padding:0;text-decoration:none;color:inherit;font:inherit;letter-spacing:inherit}
   :focus-visible{outline:2px solid var(--brand);outline-offset:3px;border-radius:4px}
   a:hover,button:hover,[aria-expanded=true],[aria-current]{color:var(--brand)}
   .brand{font-size:21px;font-weight:745;letter-spacing:-.038em;line-height:1;gap:11px;white-space:nowrap;color:var(--ink)}
   .brand>img{width:34px}
   .brand .number{width:1.76em;vertical-align:-.02em}
   :host-context([data-theme=dark]) .brand img{filter:brightness(1.45)}
   nav{gap:clamp(24px,2.4vw,36px)}nav>a,nav button{font-weight:525;gap:6px}
   .right{margin-left:auto;gap:17px}
   .profile{border:1px solid var(--border);border-radius:11px;gap:0;white-space:nowrap}
   .profile>a{padding:0 3px 0 14px;min-height:42px}
   .profile button{width:35px;justify-content:center;min-height:42px}
   .profile:hover,.icon:hover{background:var(--sky)}
   .icon{justify-content:center;width:40px;border-radius:10px}
   .ico{width:19px;height:19px}.i-down{width:15px;height:15px}
   .icon .ico{width:21px;height:21px}.more{position:relative}
   [aria-expanded=true] .i-down{transform:rotate(180deg)}
   .pop{position:absolute;z-index:1;top:calc(100% + 10px);right:0;background:var(--bg);border:1px solid var(--rule);border-radius:14px;box-shadow:var(--dp);padding:7px;min-width:244px;max-height:calc(100dvh - var(--bar) - 14px);overflow-y:auto;overscroll-behavior:contain}
   .pop a,.pop button,.phone a{padding:8px 12px;gap:12px;border-radius:8px}
   .pop a:hover,.pop button:hover,.phone a:hover{background:var(--sky)}
   .pop .ico,.phone .ico{color:var(--sub)}
   #labs,#help{right:auto;left:-18px}
   #help a:last-child,#study a:last-child{border-top:1px solid var(--rule);margin-top:5px;border-radius:0 0 8px 8px}
   .hamb,.phone{display:none}
   @media(max-width:1060px){.line{gap:3.4vw;font-size:14px}.brand{font-size:19px;gap:8px}.brand>img{width:30px}nav{gap:19px}.right{gap:7px}.profile>a{padding-left:10px;gap:7px}}
   @media(max-width:914px){
     nav{display:none}.hamb{display:flex}.right{gap:4px}
     .phone{display:block;padding:10px var(--gutter) calc(16px + env(safe-area-inset-bottom));font-size:16px;position:absolute;inset:auto 0 auto;background:var(--bg);border-top:1px solid var(--rule);box-shadow:var(--dp);max-height:calc(100dvh - var(--bar));overflow-y:auto;overscroll-behavior:contain}
     .phone a,.phone button{padding:10px 4px;gap:13px;min-height:48px}
     .phone .ico{flex-shrink:0}
     .group-head{display:flex;align-items:center}
     .group-head a{flex:1}
     .group-head button{width:48px;justify-content:center;border-radius:10px}
     .group-head button:hover,.group-head [aria-expanded=true]{background:var(--sky)}
     .phone-help{border-top:1px solid var(--rule);padding-top:6px;margin-top:6px}
     .phone-help button{width:100%;text-align:left}
     .phone .i-down{width:18px;height:18px}
     .phone-help .i-down{margin-left:auto;margin-right:11px}
     .group-items{background:var(--sky);border-radius:12px;padding:4px 12px;margin:2px 0 6px}
     .group-items a{min-height:44px;font-size:15px}
     .profile{display:flex;border:none}
     .profile>a{justify-content:center;padding:0;width:40px;min-height:44px}
     .profile>a .ico{width:21px;height:21px}
     .profile>a span,.profile button{display:none}
   }
   @media(max-width:371px){
     .line{gap:4px}.brand{font-size:16px;gap:6px}.brand>img{width:26px}
     .right{gap:0}.icon,.profile>a{width:37px}
   }
   </style><header class="top"><div class="line"><a class="brand" href="index.html"><img alt="" src="design/logo.svg"><span>Аналитика <img class="number" alt="101" src="design/brand-101.svg"></span></a>
   <nav aria-label="Основные разделы">${navLink(prog,'Программа',program)}${navLink('paths.html','Маршруты',page==='paths')}
    <div class="more"><button aria-controls="labs" aria-expanded="false" ${practice?'aria-current="page"':''}>Практика ${i('down')}</button><div class="pop" id="labs" hidden>${links(practiceList)}</div></div>
    <div class="more"><button aria-controls="help" aria-expanded="false" ${reference?'aria-current="page"':''}>Справка ${i('down')}</button>
      <div class="pop" id="help" hidden>${links([guide,...help])}</div></div>
   </nav>
   <div class="right"><button class="icon" id="theme"></button>
    <div class="more profile"><a href="personal.html" class="to-personal" aria-label="Моё обучение" ${personal?'aria-current="page"':''}>${i('user')}<span>Моё обучение</span></a><button aria-controls="study" aria-expanded="false" aria-label="Меню обучения">${i('down')}</button><div class="pop" id="study" hidden>${links([learner[0],map,...learner.slice(1)])}</div></div>
    <button class="icon hamb" aria-controls="phone" aria-expanded="false" aria-label="Меню">${i('menu')}</button>
   </div></div>
   <div id="phone" hidden class="phone" role="navigation" aria-label="Разделы учебника">
     ${links([[prog,'Программа и поиск','search'],['paths.html','Маршруты','route'],map])}
     ${group('phone-labs','practice.html','Практика','cases',practiceList.slice(1),practice)}
     ${group('phone-study','personal.html','Моё обучение','user',learner.slice(1),personal)}
     <div class="phone-help">${links([guide])}
       <button aria-controls="phone-help" aria-expanded="false">${i('about')}Справка и обратная связь${i('down')}</button>
       <div id="phone-help" class="group-items" hidden>${links(help)}</div>
     </div>
   </div></header>`;
   const $=id=>shadow.getElementById(id);
   const setTheme=dark=>{
     document.documentElement.dataset.theme=dark?'dark':'light';
     $('theme').setAttribute('aria-label',$('theme').title=dark?'Светлая тема':'Тёмная тема');
     $('theme').innerHTML=i(dark?'sun':'moon');
     window.dispatchEvent(new Event('a101-theme-change'));
   };
   setTheme(document.documentElement.dataset.theme==='dark');
   window.addEventListener('storage',e=>{
     if(e.key==='a101-theme')setTheme(e.newValue==='dark');
     if(e.key===null){
       try{setTheme(localStorage.getItem('a101-theme')==='dark')}catch{}
     }
   });
   $('theme').onclick=()=>{setTheme(document.documentElement.dataset.theme!=='dark');try{localStorage.setItem('a101-theme',document.documentElement.dataset.theme)}catch{}};
   let btn,branch;
   const panel=b=>$(b.getAttribute('aria-controls'));
   const show=(b,visible)=>{
     b.setAttribute('aria-expanded',String(visible));panel(b).hidden=!visible;
     if(b.classList.contains('hamb'))b.innerHTML=i(visible?'close':'menu');
   };
   const fold=()=>{if(branch)show(branch,false);branch=null};
   const close=()=>{fold();if(btn)show(btn,false);btn=null};
   for(const b of shadow.querySelectorAll('.line [aria-controls]'))b.onclick=()=>{
     const was=b===btn;close();
     if(!was){btn=b;show(b,true);panel(b).scrollTop=0}
   };
   for(const b of $('phone').querySelectorAll('[aria-controls]'))b.onclick=()=>{
     const was=b===branch;fold();
     if(!was){branch=b;show(b,true);b.scrollIntoView({block:'nearest'})}
   };
   document.addEventListener('click',e=>{
     if(!btn)return;
     const path=e.composedPath();
     if(!path.includes(btn)&&(!path.includes(panel(btn))||path.some(el=>el.tagName==='A')))close();
   });
   document.addEventListener('focusin',e=>{if(btn&&!e.composedPath().includes(btn)&&!e.composedPath().includes(panel(btn)))close()});
   document.addEventListener('keydown',e=>{
     if(!btn||e.key!=='Escape')return;
     if(branch){branch.focus();fold()}else{btn.focus();close()}
   });
   matchMedia('(max-width:914px)').addEventListener('change',close);

 }
});
