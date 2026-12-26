/* Share a public page, never the reader's route, account URL or local state. */
(() => {
  'use strict';
  const base='https://cosmiksoul.github.io/analytics-101/';
  const icon=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 15V3m-5 5 5-5 5 5M5 11H3.5v9h17v-9H19"/></svg>`;
  const lesson=document.body.dataset.screen==='lesson' && window.A101?.page;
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
  function showOptions(opener,link,text,badge){
    dlg?.remove();
    const box=document.createElement('dialog');
    dlg=box;
    box.id='shareDialog';
    box.setAttribute('aria-labelledby','shareHeading');
    box.setAttribute('aria-describedby','shareSummary');
    box.innerHTML=`<div class="share-panel">
      <button type="button" class="share-close" aria-label="Закрыть">×</button>
      <h2 id="shareHeading">Поделиться ${badge?'наградой':'уроком'}</h2>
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

  document.addEventListener('click',async e=>{
    const button=e.target.closest?.('button.share-lesson,button[data-share-badge]');
    if(!button)return;
    const badge=button.dataset.shareBadge;
    const slug=badge?'badge-'+badge:lesson?.file;
    if(!slug || !/^[a-z0-9-]+$/.test(slug))return;
    const name=badge?button.dataset.shareTitle:lesson?.title;
    if(!name)return;
    const title=name.trim().replace(/\s+/g,' ')+' · Аналитика 101';
    const text=badge && button.hasAttribute('data-share-earned')?
      'Моя награда в «Аналитике 101» — «'+name+'».':title;
    const url=base+slug+'.html';
    if(navigator.share && matchMedia('(pointer:coarse), (max-width:720px)').matches){
      try{
        await navigator.share({title,text,url});
        return;
      }catch(error){
        if(error.name==='AbortError')return;
      }
    }
    showOptions(button,url,text,badge);
  });
})();
