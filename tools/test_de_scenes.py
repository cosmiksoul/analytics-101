"""После сборки сайта — python tools/test_de_scenes.py (Playwright + Chromium)."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
COURSE = json.loads((ROOT / 'engine/course.json').read_text(encoding='utf-8'))
PAGES = [page for block in COURSE['blocks'] for topic in block['topics']
         for page in topic['pages'] if page.get('file')]
DE = [page for page in PAGES if page['id'].startswith('de-')]

# Проходим по сегментам именно через плеер, проверяем реальную геометрию текста.
STEPS = r"""async () => {
  const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const errors=[], stages=all('.sc-sg'), seen=new Set();
  if (!stages.length || stages.length!==PAGE.scene.steps.length) errors.push("segments");
  for(const [i,button] of stages.entries()){
    button.click();
    await new Promise(requestAnimationFrame);
    const svg=q('.de-art svg'), issue=msg=>errors.push((i+1)+' '+msg);
    if(!svg || !svg.querySelector('text')){ issue('empty'); continue; }
    if(q('#sc-title').textContent!==PAGE.scene.steps[i].title) issue('title');
    if(/NaN|undefined|Infinity/.test(svg.innerHTML)) issue('invalid values');
    seen.add(svg.innerHTML);
    const area=q('#sc-stage').getBoundingClientRect(), foot=q('.sc-foot').getBoundingClientRect();
    const labels=all('.de-art text').map(el=>[el.textContent,el.getBoundingClientRect()]);
    for(const [j,[a,p]] of labels.entries()){
      if(p.left<area.left-1||p.right>area.right+1||p.top<area.top||p.bottom>foot.top+1) issue('outside '+a);
      for(const [b,r] of labels.slice(0,j)){
        if(Math.min(r.right,p.right)-Math.max(r.left,p.left)>2 &&
           Math.min(r.bottom,p.bottom)-Math.max(r.top,p.top)>3) issue(a+' / '+b);
      }
    }
    const summary=q('.de-summary'), context=q('.de-context');
    if(summary.getBoundingClientRect().bottom>foot.top+1 || summary.scrollWidth>summary.clientWidth+1 ||
       context.scrollWidth>context.clientWidth+1) issue('caption');
    if(document.documentElement.scrollWidth>innerWidth+1) issue('document width');
    if(A101.page.id==='de-1-2'&&i===6){
      const text=q('.de-art').textContent.replace(/\s/g,'');
      if(!text.includes('Нетстроки')||!text.includes('1017')||text.split('6500').length!==3) issue('lost order');
    }
  }
  if(seen.size<2) errors.push('static');
  return {errors,count:stages.length,distinct:seen.size};
}"""


def check_home(page):
    page.goto((SITE / 'index.html').as_uri())
    for width in [320, 360, 390, 430, 768, 1280]:
        page.set_viewport_size(dict(width=width, height=820))
        for lesson in (PAGES[0], max(PAGES, key=lambda x: len(x['title']))):
            page.evaluate("p=>localStorage.setItem('a101-last', JSON.stringify(p))", lesson)
            page.reload()
            link = page.locator('#resume')
            assert link.get_attribute('href') == lesson['file']+'.html'
            assert link.evaluate("""el=>{
              const p=el.getBoundingClientRect(), area=el.parentNode.getBoundingClientRect();
              return p.width>0 && p.right<=area.right+1 && el.scrollWidth<=el.clientWidth+1 &&
                document.documentElement.scrollWidth<=innerWidth+1;
            }"""), (width, lesson['title'])


def main():
    errors, total, distinct = [], 0, 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        tab = browser.new_page(reduced_motion='reduce')
        tab.set_default_timeout(5000)
        tab.route('https://**/*', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
        tab.on('pageerror', lambda e: errors.append([tab.url, str(e)]))
        tab.on('console', lambda m: errors.append([tab.url, m.text]) if m.type == 'error' else None)
        check_home(tab)
        for lesson in DE:
            tab.goto((SITE / (lesson['file']+'.html')).as_uri())
            for width in [320, 390, 1366]:
                tab.set_viewport_size(dict(width=width, height=860))
                result = tab.evaluate(STEPS)
                total += result['count']
                distinct += result['distinct']
                if result['errors']:
                    errors.append([lesson['num'], width, result['errors']])
        browser.close()
    print(f"{len(DE)} lessons, {total} frames, {distinct} distinct drawings across 3 widths")
    assert not errors, json.dumps(errors, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
