// Public link landing page (Sites). No sessions, analytics, profile storage or third-party scripts.
const api='https://datxbpfntlimmscbtmzf.supabase.co/functions/v1/collection-card';
const site='https://analytics-101-awards.butteryhoneysuckle7.chatgpt.site';
const course='https://cosmiksoul.github.io/analytics-101/';
const pattern=/^\/c\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/;
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const headers={
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
  'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
};
function html({key='',info=null,status=200,head=false}={}){
  const href=key?course+'profile.html#'+key:course;
  const title=info?.nickname?escape(info.nickname)+' · Коллекция наград':'Коллекция наград · Аналитика 101';
  const desc=info?'Собрано наград — '+info.count+' из '+info.total+'. Аналитика 101.':'Коллекции наград учебника «Аналитика 101».';
  const url=info?site+'/c/'+key+'?v='+info.version:site+'/';
  const image=info?api+'/'+key+'/card.png?v='+info.version:course+'design/collection-preview.png';
  const label=status===404?'Коллекция недоступна':status===503?'Не удалось загрузить превью':title;
  return new Response(head?null:`<!doctype html>
<html lang="ru" prefix="og: https://ogp.me/ns#"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer">
<title>${label}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Аналитика 101">
<meta property="og:title" content="${label}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${label} · ${desc}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${label}"><meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${image}">
<style>body{background:#f4f7ff;color:#131f39;font:18px/1.45 system-ui,sans-serif;min-height:90vh;margin:0;display:grid;place-items:center}
main{width:min(86vw,32rem);overflow-wrap:anywhere}h1{font-size:clamp(28px,6vw,42px);line-height:1.08;letter-spacing:-.04em}
a{display:inline-block;background:#3150e7;color:white;padding:.7em 1em;text-decoration:none;border-radius:12px}</style>
</head><body><main><strong>Аналитика 101</strong><h1>${label}</h1>
<p>${status===404?'Владелец закрыл доступ или изменил ссылку.':info?desc:'Награды за уроки, практику и серии занятий.'}</p>
<a rel="noreferrer" href="${href}">${key?'Открыть коллекцию':'Перейти к учебнику'}</a></main>
${key?`<script>location.replace(${JSON.stringify(href)})</script>`:''}</body></html>`,{status,headers});
}

export default {
  async fetch(request){
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    const {pathname}=new URL(request.url);
    const head=request.method==='HEAD';
    if(pathname==='/')return html({head});
    const key=pathname.match(pattern)?.[1];
    if(!key)return html({head,status:404});
    try{
      const data=await fetch(api+'/'+key+'/summary.json',{redirect:'error',signal:AbortSignal.timeout(6000)});
      if(data.status===404)return html({head,status:404});
      if(!data.ok)throw Error('offline');
      const info=await data.json();
      if(!Number.isInteger(info.count)||!Number.isInteger(info.total)||info.count<0||info.count>info.total||
        !/^[0-9a-f]{12}$/.test(info.version))throw Error('invalid');
      return html({head,key,info});
    }catch{return html({head,key,status:503});}
  }
};
