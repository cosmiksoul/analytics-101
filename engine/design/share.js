/* Share a public page, never the reader's route, account URL or local state. */
(() => {
  'use strict';
  const base='https://cosmiksoul.github.io/analytics-101/';
  const icon=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 15V3m-5 5 5-5 5 5M5 11H3.5v9h17v-9H19"/></svg>`;
  const lesson=document.body.dataset.screen==='lesson' && window.A101?.page;
  const home=document.body.dataset.screen==='home' && document.querySelector('.share-home');
  if(home){
    home.insertAdjacentHTML('afterbegin',icon);
    home.hidden=false;
  }
  if(lesson && /^[a-z0-9-]+$/.test(lesson.file)){
    const make=compact=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='share-lesson';
      btn.title='Поделиться уроком';
      btn.setAttribute('aria-label',btn.title);
      btn.innerHTML=icon+(compact?'':'Поделиться уроком');
      return btn;
    };
    document.querySelector('.lesson-overline')?.append(make(true));
    const end=document.querySelector('.page-end');
    if(end){
      const button=make(false);
      const attach=()=>end.querySelector('.end-actions')?.append(button);
      attach();
      // Switching routes replaces the previous/next navigation, including its actions.
      new MutationObserver(attach).observe(end,{childList:true});
    }
  }

  let dlg;
  function showOptions(opener,link,text,subject){
    dlg?.remove();
    const box=document.createElement('dialog');
    dlg=box;
    box.id='shareDialog';
    box.setAttribute('aria-labelledby','shareHeading');
    box.setAttribute('aria-describedby','shareSummary');
    box.innerHTML=`<div class="share-panel">
      <button type="button" class="share-close" aria-label="Закрыть">×</button>
      <h2 id="shareHeading">Поделиться ${subject}</h2>
      <p id="shareSummary"></p>
      <div class="share-copy">
        <input aria-label="Публичная ссылка" readonly type="text" dir="ltr">
        <button type="button" class="btn accent" autofocus>Скопировать</button>
      </div>
      <div class="share-status" role="status"></div>
      <div class="share-networks"></div>
    </div>`;
    document.body.append(box);
    box.querySelector('#shareSummary').textContent=text;
    const field=box.querySelector('input');
    const copy=box.querySelector('.share-copy button');
    const status=box.querySelector('.share-status');
    field.value=link;
    field.onclick=()=>field.select();
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(link);
        status.textContent='Ссылка скопирована';
      }catch{
        field.focus();field.select();
        status.textContent='Ссылка выделена. Скопируйте её вручную.';
      }
    };
    const networks=[
      ['Telegram','https://t.me/share/url',{url:link,text}],
      ['ВКонтакте','https://vk.com/share.php',{url:link,title:text}],
      ['LinkedIn','https://www.linkedin.com/sharing/share-offsite/',{url:link}]
    ];
    for(const [name,path,params] of networks){
      const a=document.createElement('a');
      a.href=path+'?'+new URLSearchParams(params);
      a.target='_blank';
      a.rel='noopener noreferrer';
      a.textContent=name;
      a.setAttribute('aria-label',name+' · открыть в новой вкладке');
      box.querySelector('.share-networks').append(a);
    }
    box.querySelector('.share-close').onclick=()=>box.close();
    box.onclick=e=>{if(e.target===box)box.close();};
    box.onclose=()=>{
      box.remove();
      if(opener.isConnected)opener.focus({preventScroll:true});
    };
    box.showModal();
  }

  function payload(button){
    if(button===home){
      // Link previews are cached by URL. Use only the current cover digest,
      // never the reader's route, incoming query string or a timestamp.
      const meta=key=>document.querySelector('meta[property="og:'+key+'"]')?.content;
      const version=meta('image')?.match(/\/share-preview-([0-9a-f]{12})\.png$/)?.[1];
      const title=meta('title')||'Аналитика 101';
      return {url:base+(version?'?v='+version:'index.html'),title,text:title,subject:'курсом'};
    }
    if(button.hasAttribute('data-share-profile')){
      const url=button.dataset.shareProfile;
      const prefix=base+'profile.html#';
      const direct=url.startsWith(prefix)&&/^[a-zA-Z0-9_-]{16,128}$/.test(url.slice(prefix.length));
      const card=/^https:\/\/analytics-101-awards\.butteryhoneysuckle7\.chatgpt\.site\/c\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\?v=[0-9a-f]{12}$/.test(url);
      if(!direct&&!card)return;
      const title='Коллекция наград · Аналитика 101';
      return {url,title,text:title,subject:'коллекцией'};
    }
    const badge=button.dataset.shareBadge;
    const slug=badge?'badge-'+badge:lesson?.file;
    if(!slug || !/^[a-z0-9-]+$/.test(slug))return;
    const name=badge?button.dataset.shareTitle:lesson?.title;
    if(!name)return;
    const title=name.trim().replace(/\s+/g,' ')+' · Аналитика 101';
    const text=badge && button.hasAttribute('data-share-earned')?
      'Моя награда в «Аналитике 101» — «'+name+'».':title;
    return {url:base+slug+'.html',title,text,subject:badge?'наградой':'уроком'};
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest?.('button.share-lesson,button.share-home,button[data-share-badge],button[data-share-profile]');
    if(!button)return;
    const item=payload(button);
    if(!item)return;
    const {title,text,url,subject}=item;
    if(navigator.share && matchMedia('(pointer:coarse), (max-width:720px)').matches){
      try{
        await navigator.share({title,text,url});
        return;
      }catch(error){
        if(error.name==='AbortError')return;
      }
    }
    showOptions(button,url,text,subject);
  });
})();
