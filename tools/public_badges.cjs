// Static pages and the cabinet use the same catalog, rendering and conditions.
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{},document:{readyState:'loading',addEventListener(){}}};
vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),context);
const {collect,medal,groups,names,esc}=context.window.CourseBadges;
const items=collect().items;
const codes=vm.runInNewContext(fs.readFileSync(require.resolve('../supabase/functions/course-sync/awards.js'),'utf8')
  .replaceAll('export function ', 'function ')+'\nbadgeCodes');
if(items.length!==codes.size || items.some(b=>!codes.delete(b.id)))throw Error('Badge catalog and cloud allowlist differ');
if(process.argv[3]){
  // The reader of a public link needs only illustrations and labels. Do not
  // bundle the code that collects progress or attaches learning listeners.
  const cards=items.map(({id,group,tone,mod,icon,number,title})=>({id,group,tone,mod,icon,number,title}));
  const art=fs.readFileSync(require.resolve('../engine/medals.js'),'utf8');
  fs.writeFileSync(process.argv[3],`(()=>{\n'use strict';\n${art}\nconst cards=${JSON.stringify(cards)};
window.CourseBadges={publicItems:()=>cards,medal,esc:${esc},...${JSON.stringify({groups,names})}};\n})();\n`);
}
process.stdout.write(JSON.stringify(items.map(b=>({
  id:b.id, group:b.group, tone:b.tone, title:b.title, link:b.link, detail:b.detail,
  caption:b.group==='chapter'?b.mod.toUpperCase()+' · Глава '+b.number:
    b.group==='module'?'Медаль модуля':groups[b.group], svg:medal(b,true)
}))));
