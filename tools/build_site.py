"""Сборка сайта «Аналитика 101» в папку site/: главная, оглавление, справочники, 404, уроки и материалы.

python3 build.py --all && python3 tools/build_site.py      полная сборка
python3 tools/build_site.py --no-materials                  без копирования материалов (быстрый просмотр)

Берёт engine/course.json (структура и тексты), pages/<id>/article.html (лид, заголовок «Идеи» и пилюли страницы),
dist/standalone/*.html (собранные страницы) и dist/materials/ (материалы, кроме служебного index.json).
Главная, оглавление, справочники и 404 кладутся ещё и в dist/standalone/, чтобы папку страниц можно было открыть локально.

Оглавление собрано на том же каркасе, что и страницы: боковина с блоками и темами, колонка чтения 700px.
У каждой страницы в оглавлении — её основная мысль (заголовок раздела «Идея») и превью (лид статьи).
"""
import html
from functools import cache
import json
import re
import shutil
import sys
from string import Template
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from build import (CREDIT, LICENSE_FOOTER, LEGAL_LINKS, SITE_URL, FAVICON, FAVICON_TAG,  # noqa: E402
                   FONTS, SHARE_IMAGE, SHARE_FILENAME, SHARE_MODULES, SHARE_LESSONS,
                   CARD_DIR, lesson_card, esc, share_meta, module_links, NOTEBOOKS)

from tools import agent_export, design, obsidian, outcomes, team_preview  # noqa: E402
from tools import investigations  # noqa: E402
from tools.learning_paths import compile_paths  # noqa: E402
from tools.course_labs import build_labs, lab_catalog, cases, searchable_labs  # noqa: E402
from tools.module_guides import collect, guide_body  # noqa: E402

from tools.learning import (study_pages, stage_counts, compact_paths,
                            catalog, practice, task_prompts)  # noqa: E402
from tools.cloud import prepare as prepare_cloud, endpoint  # noqa: E402
from tools.badges import install as install_badges, public_pages, public_profile  # noqa: E402

SITE = ROOT / 'site'
DIST = ROOT / 'dist'
COURSE = json.loads((ROOT / 'engine' / 'course.json').read_text(encoding='utf-8'))
NB = ' '


def plural(n, forms):
    n = abs(n) % 100
    if 10 < n < 20:
        return forms[2]
    return forms[0] if n % 10 == 1 else forms[1] if 2 <= n % 10 <= 4 else forms[2]


def count(n, forms):
    return f'{n}{NB}{plural(n, forms)}'




def duration(mins):
    m = int(5 * round(mins / 5))
    if m < 60:
        return f'≈{NB}{m}{NB}мин'
    h, r = divmod(m, 60)
    return f'≈{NB}{h}{NB}ч{NB}{r}{NB}мин' if r else f'≈{NB}{h}{NB}ч'


def plain(s):
    s = re.sub(r'<sup\b.*?</sup>|<a class="ref".*?</a>|<span class="ref-sep">.*?</span>|<span class="sn">.*?</span>', '', s, flags=re.S)
    return re.sub(r'[ \t\r\n]+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()  # неразрывные пробелы страницы сохраняем


def typo(s):
    """Неразрывный пробел после слов из одной-двух букв (предлоги, союзы) и перед тире — как в тексте страниц."""
    s = re.sub(r'(?<![\w-])([А-ЯЁа-яё]{1,2}) ', '\\1' + NB, s)
    return s.replace(' — ', NB + '— ')


_ART = {}


def article(pid):
    if pid not in _ART:
        _ART[pid] = (ROOT / 'pages' / pid / 'article.html').read_text(encoding='utf-8')
    return _ART[pid]


def lead_of(pid):
    """Лид страницы: о чём она и что читатель сможет после неё."""
    m = re.search(r'<p class="lead">(.*?)</p>', article(pid), re.S)
    if not m:
        raise SystemExit(f'{pid}: в статье нет лида <p class="lead">')
    return plain(m.group(1))


def idea_of(pid):
    """Основная мысль страницы — заголовок раздела «Идея» без слова «Идея:»."""
    m = re.search(r'<h2 id="idea"[^>]*>(.*?)</h2>', article(pid), re.S)
    if not m:
        raise SystemExit(f'{pid}: в статье нет заголовка раздела «Идея»')
    t = plain(m.group(1))
    return re.sub(r'^Идея:\s*', '', t)


def ready_pages(block):
    return [p for t in block['topics'] for p in t['pages'] if p.get('file')]


def topic_pages(topic):
    return [p for p in topic['pages'] if p.get('file')]


def page(title, desc, main, nav='', crumbs='', side=None, cls='', *, share_path=None, study_data=None, search_data=None, short_tasks=()):
    """Обёртка страницы. С side — каркас страниц курса (боковина + колонка чтения), без — простая колонка .wrap."""
    screen = cls.split()[-1] if cls else '404'
    if cls.startswith('guide '):
        screen = 'guide'
    css = (ROOT / 'engine' / 'base.css').read_text(encoding='utf-8')
    if screen not in ('home', 'curators', 'outcomes', 'notebooks', 'survey', 'start'):
        css += '\n' + (ROOT / 'engine' / 'site.css').read_text(encoding='utf-8')
    js = (ROOT / 'engine' / 'site.js').read_text(encoding='utf-8')
    data = {'storageKey': COURSE['storageKey']}
    if cls == 'start':
        routes, _ = compile_paths(COURSE)
        data = {'routes': {key: {'title': route['title'], 'stages': [s['title'] for s in route['stages']]}
                           for key, route in routes.items()}}
        js = ''
    if cls == 'team':
        css += '\n' + (team_preview.UI / 'preview.css').read_text('utf8')
        js = (team_preview.UI / 'preview.js').read_text('utf8')
    if cls == 'curators':
        data['modules'] = [
            dict(key=b['key'], name=design.NAMES.get(b['key'], b['name']),
                 topics=[dict(n=t['n'], name=t['name']) for t in b['topics'] if topic_pages(t)])
            for b in COURSE['blocks'] if b['ready'] and ready_pages(b)
        ]
        js = (ROOT / 'engine' / 'curators' / 'page.js').read_text(encoding='utf-8')
    if cls == 'outcomes':
        js = (ROOT / 'engine' / 'outcomes' / 'page.js').read_text(encoding='utf-8')
    if cls == 'survey':
        data = {}
        js = (ROOT / 'engine' / 'survey.js').read_text(encoding='utf-8')
    if cls == 'notebooks':
        data = {'courseUrl': SITE_URL, 'modules': [
            dict(key=b['key'], name=design.NAMES[b['key']], topics=[
                dict(name=t['name'], url=NOTEBOOKS.get(f'{b["key"]}-{t["n"]}', {}).get('url', ''),
                     lessons=[{k: p[k] for k in ('id', 'num', 'title', 'file')} for p in topic_pages(t)])
                for t in b['topics'] if topic_pages(t)])
            for b in COURSE['blocks'] if ready_pages(b)
        ]}
        js = (ROOT / 'engine' / 'notebooks.js').read_text(encoding='utf-8')
    if cls in ('license', 'privacy'):
        css += '\n' + (ROOT / 'engine' / 'license.css').read_text(encoding='utf-8')
        js = ''
    if cls == 'license':
        data = {'url': SITE_URL, 'lessons': {p['id']: [p['title'], p['file']]
                                            for b in COURSE['blocks'] for p in ready_pages(b)}}
        js = (ROOT / 'engine' / 'license.js').read_text(encoding='utf-8')
    if study_data is not None:
        data.update(study_data)
        css += '\n' + (ROOT / 'engine' / 'study.css').read_text(encoding='utf-8')
        js = '\n'.join((ROOT / 'engine' / name).read_text(encoding='utf-8')
                         for name in ('study.js', cls.split()[-1] + '.js'))
    if cls == 'study practice':
        data['formats'] = lab_catalog()
        titles = {c['key']: investigations.book_title(c) for c in cases()}
        data['books'] = {key: [titles[key], *meta] for key, meta in investigations.TOPICS.items()}
        js += '\n(() => {\n' + (ROOT / 'engine/labs/case-figures.js').read_text('utf8')
        js += (ROOT / 'engine/practice-hub.js').read_text('utf8') + '\n})();'
    if cls in ('home', 'course'):
        pages = [p for b in COURSE['blocks'] for p in ready_pages(b)]
        data['optional'] = [p['id'] for p in pages if p.get('optional')]
        js = (ROOT / 'engine' / 'route.js').read_text(encoding='utf-8') + '\n' + js
        if cls == 'home':
            data['search'] = search_data
            data['labs'] = lab_catalog()
            js = (ROOT / 'engine/program-search.js').read_text(encoding='utf-8') + '\n' + js
            data['paths'] = compact_paths(COURSE)
            data['studyStages'] = stage_counts(COURSE)
            data['catalog'] = progress_catalog()
            js += '\n' + '\n'.join((ROOT / 'engine' / f).read_text(encoding='utf-8')
                                         for f in ('journal.js', 'personal-transfer.js', 'transfer.js'))
    if cls == 'personal':
        from tools.personal import dashboard
        data.update(dashboard(COURSE, progress_catalog()))
        data['courseUrl'] = SITE_URL
        for lesson in data['lessons'].values():
            lesson['vaultName'] = obsidian.lesson_name(lesson['mod'], lesson)
        data['shortTasks'] = short_tasks
        data['caseCards'] = [dict(key=c['key'], title=c['title'], lessons=[s['lesson'] for s in c['steps']])
                             for c in cases()]
        data['labs'] = lab_catalog()
        css += '\n' + '\n'.join((ROOT / 'engine' / f).read_text(encoding='utf-8')
                                     for f in ('journal.css', 'personal.css', 'personal-obsidian.css'))
        js = '\n'.join((ROOT / 'engine' / f).read_text(encoding='utf-8')
                       for f in ('route.js', 'journal.js', 'badge-shelf.js', 'obsidian-zip.js',
                                 'personal-obsidian.js', 'personal.js', 'local-data.js'))
    if cls in ('home', 'study practice'):
        js = (ROOT / 'engine/search.js').read_text(encoding='utf-8') + '\n' + js
    if cls in ('home', 'personal', 'study paths', 'study practice'):
        js = (ROOT / 'engine/continuation.js').read_text(encoding='utf-8') + '\n' + js
    a101 = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    top = design.NAV
    if side is not None:
        js = (ROOT / 'engine/drawer.js').read_text(encoding='utf-8') + '\n' + js
        top += ('<header class="top"><div class="top-in"><button type="button" class="btn ghost small menu-btn" '
                'id="menuBtn" aria-controls="side" aria-expanded="false">Модули и главы</button>'
                f'<span class="crumbs" id="crumbs">{esc(crumbs)}</span><span class="spacer"></span>{nav}</div></header>\n')
    if study_data is not None:
        heading, main = main.split('</header>', 1)
        top += design.intro(screen, heading + '</header>')
        if screen == 'practice':
            hub = (ROOT / 'engine/practice-hub.html').read_text('utf8')
            main = investigations.overview(hub, data['books']) + main
    if cls == 'download':
        js = ''
        header, main = main.split('</header>', 1)
        top += header + '</header>'
    if cls in ('course', 'personal', 'outcomes', 'notebooks', 'survey', 'start', 'team', 'download') or study_data is not None:
        main += '\n' + LICENSE_FOOTER
    if side is not None:
        body = (top + f'<div class="shell {cls}">\n<nav class="side" id="side" aria-label="Оглавление">\n{side}\n</nav>\n'
                f'<main class="main" id="top">\n<article class="article">\n{main}\n</article>\n</main>\n</div>\n'
                '<div class="scrim" id="scrim" hidden></div>\n')
    elif screen in ('home', 'curators', 'outcomes', 'notebooks', 'survey', 'start'):
        body = top + f'<main class="{screen}" id="top">\n{main}\n</main>\n'
    else:
        body = top + f'<main class="wrap {cls}">\n{main}\n</main>\n' + design.FOOT
    social = share_meta(share_path, title, desc) if share_path is not None else ''
    return ('<!doctype html>\n<html lang="ru" prefix="og: https://ogp.me/ns#" data-theme="light">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            f'{FAVICON_TAG}'
            f'<title>{esc(title)}</title>\n<meta name="description" content="{esc(desc)}">\n{social}\n<style>\n{css}</style>\n'
            f'{design.head(screen)}</head>\n<body data-screen="{screen}">\n' + body +
            f'<script>window.A101 = {a101};</script>\n<script>\n{js}</script>\n</body>\n</html>\n')


def block_stats(b):
    pages = ready_pages(b)
    total = sum(p.get('minutes') or 0 for p in pages)
    return pages, total


# ---------- главная ----------

SAMPLE_PAGE = 'da-3-2'


CHAPTERS = ('глава', 'главы', 'глав')
LESSONS = ('урок', 'урока', 'уроков')
# Краткая ориентация на главной. Состав и порядок программы всегда берём из course.json.
HINTS = {
    'da': 'Python, SQL, статистика и A/B-тесты',
    'bi': 'Графики, метрики и дашборды',
    'de': 'Сбор, хранение и проверка данных',
    'ml': 'Прогнозы, обучение и оценка моделей',
    'ai': 'Языковые модели, поиск и ИИ-агенты',
    'team': 'Заказчики, приоритеты, Git и работа с коллегами',
}


def route_text(full, core, cls=''):
    return (f'<span class="{cls}" data-all-text="{esc(full)}" data-core-text="{esc(core)}">{esc(full)}</span>')


def route_counts(topics, pages, cls=''):
    chapters = sum(any(p.get('file') and not p.get('optional') for p in t['pages']) for t in topics)
    main = sum(not p.get('optional') for p in pages)
    return (route_text(count(len(topics), CHAPTERS), count(chapters, CHAPTERS), cls)
            + route_text(count(len(pages), LESSONS), count(main, LESSONS), cls))


def route_switch(pages, *, short=False):
    primary = [p for p in pages if not p.get('optional')]
    if len(primary) == len(pages):
        return ''
    def summary(items):
        return count(len(items), LESSONS) + ' · ' + duration(sum(p.get('minutes') or 0 for p in items))
    all_text = 'Видны все уроки' if short else 'Полная программа · ' + summary(pages)
    core_text = 'Уроки на выбор скрыты' if short else 'Без уроков на выбор · ' + summary(primary)
    return ('<div class="route-options"><label class="route-label">'
            '<input type="checkbox" role="switch" data-route-toggle>Основной маршрут</label>'
            + route_text(all_text, core_text, 'route-info') + '</div>')


@cache
def progress_catalog():
    """Файл прогресса хранит только идентификаторы. Подписи и допустимые ответы берём из текущей сборки."""
    catalog = {}
    pages = [p for block in COURSE['blocks'] for p in ready_pages(block)]
    for p in pages:
        markup = article(p['id'])
        sections = re.findall(r'<section [^>]*data-title="([^"]*)"[^>]*>\s*<h2 id="([^"]+)"', markup)
        source = DIST / 'materials' / p['file'] / (p['file'] + '.md')
        questions = source.read_text(encoding='utf-8').partition('## Глоссарий')[0].rsplit('\n## ', 1)[-1]
        letters = ''.join(re.findall(r'^   ([АБВГ])\)', questions, re.M))
        ids = re.findall(r'data-q="([^"]+)"', markup)
        choices = re.findall(r'АБВГ?', letters)
        if (len(choices) != len(ids) or ''.join(choices) != letters
                or len(sections) != len(re.findall(r'<section [^>]*data-sec=', markup))):
            raise ValueError(f'{p["id"]} — проверьте разделы и варианты ответов')
        catalog[p['id']] = {
            'sections': {key: html.unescape(name) for name, key in sections},
            'choices': dict(zip(ids, map(len, choices))),
        }
    return catalog


def program_module(block, vocabulary):
    key = block['key']
    name = design.NAMES.get(key, block['name'])
    hint = HINTS.get(key, '')
    chapters, pages = [], ready_pages(block)
    for t in block['topics']:
        tp = topic_pages(t)
        if not tp:
            continue
        rows = []
        for p in tp:
            opt = '<small>на выбор</small>' if p.get('optional') else ''
            timing = f'{p["minutes"]} мин' if p.get('minutes') else ''
            words = json.dumps(vocabulary[p['id']], ensure_ascii=False, separators=(',', ':'))
            rows.append(f'<li><a class="lesson" href="{p["file"]}.html" data-lesson="{p["id"]}" data-terms="{esc(words)}">'
                        f'<span class="lesson-num num">{p["num"]}</span><span class="lesson-name">{esc(p["title"])}{opt}</span>'
                        f'<span class="lesson-time">{timing}</span></a></li>')
        chapter_ids = ' '.join(p['id'] for p in tp)
        core_count = sum(not p.get('optional') for p in tp)
        chapters.append(
            f'<details class="unit chapter" id="unit-{key}-{t["n"]}"><summary>'
            f'<span class="unit-num num">{t["n"]}</span><span class="unit-name">{esc(t["name"])}</span>'
            f'<span class="unit-meta qty" data-pages="{chapter_ids}" data-fmt="{{n}} / {{t}}" data-core-empty="{count(core_count, LESSONS)}" data-empty="{count(len(tp), LESSONS)}">{count(len(tp), LESSONS)}</span>'
            f'<i data-icon="down"></i></summary><ol>{"".join(rows)}</ol></details>')
    if not chapters:
        return f'<a class="pending" href="course.html#{key}">{esc(name)} · В работе</a>'
    ids = ' '.join(p['id'] for p in pages)
    totals = route_counts([t for t in block['topics'] if topic_pages(t)], pages, 'metric')
    return f'''<details class="subject module" id="module-{key}" data-key="{key}" data-label="{esc(block['name'])}">
  <summary>
    <i data-volume="{key}"></i>
    <span class="title"><strong>{esc(name)}</strong><small class="description">{esc(hint)}</small>
      <small class="compact">{totals}</small>
      <small class="progress-label" data-pages="{ids}" data-fmt="Пройдено {{n}} из {{t}}" data-hide-zero hidden></small>
    </span>
    {totals}<i data-icon="plus"></i>
  </summary>
  <div class="inside">
    <div class="subject-tools"><a href="course.html#{key}">Оглавление модуля</a>
      {module_links(key)}<button type="button" class="open-units" hidden>Все уроки</button>
    </div>
    {"".join(chapters)}
  </div>
</details>'''


def program(vocabulary):
    blocks = [b for b in COURSE['blocks'] if b['ready']]
    modules = '\n'.join(program_module(b, vocabulary) for b in COURSE['blocks'])
    topics = [t for b in blocks for t in b['topics'] if topic_pages(t)]
    pages = [p for t in topics for p in topic_pages(t)]
    totals = route_counts(topics, pages)
    ids = ' '.join(p['id'] for p in pages)
    return f'''<section id="program" class="wrap program" aria-labelledby="programHeading">
  <div class="program-head">
    <div class="program-label"><h2 id="programHeading">Программа курса</h2>
      <p id="totals">{count(len(blocks), ('модуль','модуля','модулей'))} · {totals}</p>
      <span id="courseProgress" data-pages="{ids}" data-fmt="Весь курс · {{n}} из {{t}}" data-hide-zero hidden></span>
    </div>
    <div class="finder" id="programTools" hidden>
      <label class="search"><i data-icon="search"></i>
        <input id="programQuery" type="search" aria-label="Поиск по урокам, главам, терминам и заданиям"
          placeholder="Урок, термин или задача" autocomplete="off" spellcheck="false"><kbd>/</kbd></label>
      <label class="scope">
        <input type="checkbox" role="switch" data-route-toggle>
        Без уроков на выбор
      </label>
    </div>
  </div>
  <div class="program-options">
    <span class="route-info" hidden><span>Основной маршрут · </span>{count(sum(not p.get("optional") for p in pages), LESSONS)}
      <button type="button" id="showFull">Показать все</button></span>
    <button type="button" id="favorites" aria-pressed="false" hidden>Закладки</button>
    <label class="expand-program" hidden><input type="checkbox" id="allChapters">Раскрыть все модули</label>
  </div>
  <div class="search-info" id="searchInfo" hidden><span role="status" id="foundLessons"></span>
    <button type="button" id="clearProgram">Сбросить</button>
  </div>
  <ol id="searchResults" aria-label="Результаты поиска" hidden></ol>
  {modules}
  <div class="program-tail">
    <a class="textLink" href="course.html"><i data-icon="list"></i>Полное оглавление</a>
    <a class="textLink" href="map.html"><i data-icon="map"></i>Карта знаний</a>
    <a class="textLink" href="download.html"><i data-icon="download"></i>Скачать для Obsidian</a>
  </div>
</section>'''


def download_html(full, modules, paths):
    def size(value):
        if value < 1024**2:
            return f'{round(value / 1024)} КБ'
        return f'{value / 1024**2:.1f} МБ'.replace('.', ',')

    def row(item):
        key, title, total, href, length = item
        art = (f'<i data-volume="{key[7:]}"></i>' if key.startswith('module-')
               else '<i data-icon="route"></i>')
        return (f'<a class="vault-row" id="{key}" href="{href}" download>'
                f'{art}<span><strong>{esc(title)}</strong><small>{count(total, LESSONS)} · ZIP · {size(length)}</small></span>'
                '<i data-icon="download"></i></a>')

    _, _, total, href, length = full
    source = Template((ROOT / 'engine/download.html').read_text(encoding='utf8'))
    main = source.substitute(lessons=count(total, LESSONS), href=href, size=size(length),
                             modules='\n'.join(map(row, modules)), paths='\n'.join(map(row, paths)))
    return page('Учебник в Obsidian · Аналитика 101',
                'Скачать уроки в Markdown со связями между темами и словарём терминов.',
                main, cls='download', share_path='download.html')


def portraits():
    return (ROOT / 'engine' / 'portraits.svg').read_text(encoding='utf-8').strip()


def curators_html():
    folder = ROOT / 'engine' / 'curators'
    lessons = {p['id']: (b, t, p) for b in COURSE['blocks'] if b['ready']
               for t in b['topics'] for p in topic_pages(t)}
    tip = Template((folder / 'tip.html').read_text(encoding='utf-8'))
    examples = json.loads((folder / 'examples.json').read_text(encoding='utf-8'))
    cards = []
    for item in examples:
        block, topic, lesson = lessons[item['id']]
        key = block['key']
        cards.append(tip.substitute(
            module=key, chapter=topic['n'], name=esc(design.NAMES.get(key, block['name'])),
            topic=esc(topic['name']), num=esc(lesson['num']), title=esc(lesson['title']),
            url=lesson['file'] + '.html', question=esc(item['question']), answer=esc(item['answer']),
            inactive=' aria-hidden="true" inert' if cards else ' aria-hidden="false"'))
    main = Template((folder / 'page.html').read_text(encoding='utf-8')).substitute(
        portraits=portraits(), notebook=(folder / 'notebook.svg').read_text(encoding='utf-8'),
        tips=''.join(cards), credit=CREDIT, legal_links=LEGAL_LINKS)
    return page(f'Стать куратором · {COURSE["title"]}',
                'Предложите разбор для урока или станьте куратором главы бесплатного учебника «Аналитика 101».',
                main, cls='curators', share_path='curators.html')


def index_html(vocabulary, tasks, examples):
    pages = [p for b in COURSE['blocks'] for p in ready_pages(b)]
    total = sum(p.get('minutes') or 0 for p in pages)
    sp = next(p for p in pages if p['id'] == SAMPLE_PAGE)
    modules = count(SHARE_MODULES, ('модуль', 'модуля', 'модулей'))
    lessons = count(SHARE_LESSONS, LESSONS)
    intro = (f'{modules} и {lessons} с практикой. Пишите запросы на SQL, стройте дашборды, '
             'собирайте данные, обучайте модели и создавайте ИИ-агентов.')
    template = Template((ROOT / 'engine' / 'home.html').read_text(encoding='utf-8'))
    demo = Template((ROOT / 'engine' / 'join.html').read_text(encoding='utf-8'))
    main = template.substitute(
        first=pages[0]['file'] + '.html', hours=f'{round(total / 60)} ч',
        join_demo=demo.substitute(sample=sp['file'] + '.html', sample_num=sp['num'], portraits=portraits()),
        program=program(vocabulary), credit=CREDIT, legal_links=LEGAL_LINKS,
        transfer=(ROOT / 'engine' / 'transfer.html').read_text(encoding='utf-8'))
    return page(f'{COURSE["title"]} — бесплатный интерактивный курс о работе с данными', intro, main, cls='home', share_path='',
                search_data=dict(tasks=task_prompts(tasks), cases=examples, labs=searchable_labs()))


# ---------- оглавление ----------

def course_html():
    chips = ''.join(f'<a href="course.html#{b["key"]}" data-mod="{b["key"]}">{esc(design.short_name(b))}</a>' for b in COURSE['blocks'])
    sides, mods = [], []
    for b in COURSE['blocks']:
        k = b['key']
        name = design.NAMES.get(k, b['name'])
        if b['ready']:
            pages, total = block_stats(b)
            planned = sum(len(t['pages']) for t in b['topics'])
            partial = len(pages) < planned
            timing = duration(total) + ' чтения'
            coverage = f'Доступно {len(pages)} из {planned}. ' if partial else ''
            core_time = duration(sum(p.get('minutes') or 0 for p in pages if not p.get('optional')))
            ids = ' '.join(p['id'] for p in pages)
            toc, cards = [], []
            for t in b['topics']:
                tp = topic_pages(t)
                tids = ' '.join(p['id'] for p in tp)
                tmin = sum(p.get('minutes') or 0 for p in tp)
                if not tp:
                    toc.append(f'      <li><a href="#{k}-{t["n"]}"><b class="n">{t["n"]}</b><span>{esc(t["name"])}</span></a></li>')
                    planned_rows = ''
                    for p in t['pages']:
                        label = f'{esc(p["num"])} · {esc(p["plan"])}' + (' · на выбор' if p.get("optional") else '')
                        if k == 'team':
                            label = f'<a href="team.html#lesson-{p["num"].replace(".", "-")}">{label}</a>'
                        planned_rows += f'<li>{label}</li>'
                    cards.append(
                        f'    <section class="topic" id="t-{k}-{t["n"]}">\n'
                        f'      <h2><span class="sn">{t["n"]}</span>{esc(t["name"])}</h2>\n'
                        f'      <p class="tmeta">В работе</p><p class="tlead">{esc(typo(t.get("lead", "")))}</p>\n'
                        f'      <ul class="note">{planned_rows}</ul>\n    </section>')
                    continue
                toc.append(f'      <li><a href="#{k}-{t["n"]}"><b class="n">{t["n"]}</b><span>{esc(t["name"])}</span>'
                           f'<small class="tc" data-pages="{tids}" data-fmt="{{n}}/{{t}}"></small></a></li>')
                primary = [p for p in tp if not p.get('optional')]
                core_meta = count(len(primary), LESSONS) + ' · ' + duration(sum(p.get('minutes') or 0 for p in primary))
                meta = route_text(count(len(tp), LESSONS) + ' · ' + duration(tmin), core_meta)
                rows = []
                for p in tp:
                    rows.append(
                        f'        <li class="lesson"><input type="checkbox" data-page="{p["id"]}" aria-label="Пройдено: {p["num"]} {esc(p["title"])}">'
                        f'<span class="pn">{p["num"]}</span><div class="lb"><a class="lt" href="{p["file"]}.html">{esc(p["title"])}</a>{" · на выбор" if p.get("optional") else ""}'
                        f'<p class="li"><span>Идея:</span> {esc(typo(idea_of(p["id"])))}</p>'
                        f'<p class="lp">{esc(typo(lead_of(p["id"])))}</p></div>'
                        f'<span class="pm">{duration(p["minutes"]) if p.get("minutes") else ""}</span>'
                        f'<button type="button" class="mk" data-mark="{p["id"]}" aria-label="В закладки">☆</button></li>')
                cards.append(
                    f'    <section class="topic" id="t-{k}-{t["n"]}">\n'
                    f'      <h2><span class="sn">{t["n"]}</span><a class="th" href="{tp[0]["file"]}.html">{esc(t["name"])}</a></h2>\n'
                    f'      <p class="tmeta">{meta} · <span class="tcnt" data-pages="{tids}">0 из {len(tp)}</span></p>\n'
                    + (f'      <p class="tlead">{esc(typo(t["lead"]))}</p>\n' if t.get('lead') else '')
                    + f'      <ol class="lessons">\n' + '\n'.join(rows) + '\n      </ol>\n    </section>')
            sides.append(
                f'<div class="side-mod" data-mod="{k}" hidden>\n  <h4><i data-volume="{k}"></i>Главы модуля</h4>\n  <ul class="toc">\n' + '\n'.join(toc) + '\n  </ul>\n'
                f'  <div class="side-prog"><div class="bar" data-pages="{ids}"><i></i></div>'
                f'<span class="cnt" data-pages="{ids}" data-fmt="Пройдено {{n}} из {{t}}">Пройдено 0 из {len(pages)}</span></div>\n'
                f'  <div class="side-marks" hidden><h4>Закладки</h4><ul class="toc marks"></ul></div>\n</div>')
            mods.append(
                f'<section class="mod" id="m-{k}" data-mod="{k}" data-name="{esc(name)}" hidden>\n'
                f'  <p class="eyebrow">{esc(COURSE["title"])} · <b>Оглавление модуля</b></p>\n  <h1>{esc(name)}</h1>\n'
                + (f'  <p class="lead">{esc(typo(b["lead"]))}</p>\n' if b.get('lead') else '')
                + f'  <div class="meta-row">{route_counts([t for t in b["topics"] if topic_pages(t)], pages, "pill")}'
                f'{route_text(timing, core_time + " чтения", "pill")}'
                f'<span class="pill prog" data-pages="{ids}" data-fmt="пройдено {{n}} из {{t}}">пройдено 0 из {len(pages)}</span></div>\n'
                f'  {route_switch(pages, short=True)}<p class="route-alert" hidden></p><div class="toc-tools">{module_links(k)}{design.curator_invite(b)}<label><input type="checkbox" class="compact-toggle">Только названия</label></div>\n'
                f'  {design.SURVEY_INVITE}\n'
                f'  <p class="note">{coverage}<a href="personal.html">Моё обучение</a> · <a href="index.html#progress">Перенести на другое устройство</a></p>\n'
                + '\n'.join(cards) + '\n</section>')
        else:
            toc = '\n'.join(f'      <li><span><b class="n">{t["n"]}</b>{esc(t["name"])}</span></li>' for t in b['topics'])
            sides.append(f'<div class="side-mod" data-mod="{k}" hidden>\n  <h4><i data-volume="{k}"></i>Главы модуля</h4>\n  <ul class="toc">\n{toc}\n  </ul>\n</div>')
            rows = '\n'.join(f'    <li><span class="tn">{t["n"]}</span><span>{esc(t["name"])}</span><span class="badge">в{NB}работе</span></li>'
                             for t in b['topics'])
            mods.append(
                f'<section class="mod" id="m-{k}" data-mod="{k}" data-name="{esc(name)}" hidden>\n'
                f'  <p class="eyebrow">{esc(COURSE["title"])} · <b>Оглавление модуля</b></p>\n  <h1>{esc(name)}</h1>\n'
                f'  <p class="lead">Модуль в{NB}работе: темы взяты из{NB}программы, страницы пишутся.</p>\n'
                f'  <div class="meta-row"><span class="pill">{count(len(b["topics"]), CHAPTERS)}</span><span class="pill">в{NB}работе</span></div>\n'
                f'  <ol class="soon-list">\n{rows}\n  </ol>\n</section>')
    side = f'<h4>Модули</h4>\n<div class="blocks">{chips}</div>\n' + '\n'.join(sides)
    return page(f'Оглавление · {COURSE["title"]}', f'Модули, темы и страницы курса «{COURSE["title"]}» с отметками о пройденном.',
                '\n'.join(mods), nav='<a class="btn ghost small" href="index.html#progress">Прогресс</a>', crumbs='Оглавление', side=side, cls='course', share_path='course.html')


def lost_html():
    main = ('<section class="lost"><p class="eyebrow">Ошибка 404</p><h1>Такой страницы нет</h1>'
            '<p>Возможно, ссылка устарела или в адресе опечатка. Все страницы курса собраны в оглавлении.</p>'
            '<div class="acts"><a class="btn accent" href="course.html">Оглавление курса</a>'
            '<a class="btn ghost" href="index.html">Главная</a></div></section>')
    return page(f'Страница не найдена · {COURSE["title"]}', 'Такой страницы в курсе нет.', main)


def main():
    with_materials = '--no-materials' not in sys.argv[1:]
    built = {'course.html': course_html(), '404.html': lost_html()}
    team = next((b for b in COURSE['blocks'] if b['key'] == 'team'), None)
    if team:
        built['team.html'] = page('Аналитик в команде · Аналитика 101',
                                  'Все 18 занятий с практикой, материалами и подробными планами уроков.',
                                  team_preview.render(team), cls='team', share_path='team.html')
    tasks = practice(catalog(COURSE))
    vocabulary = {}
    for block in COURSE['blocks']:
        if not block['ready'] or not ready_pages(block):
            continue
        terms, links = collect(block, ROOT, article)
        for title, variants in terms.values():
            for (en, _), uses in variants.items():
                for _, lesson, anchor in uses:
                    vocabulary.setdefault(lesson['id'], []).append((title, en, anchor))
        key = block['key']
        name = design.NAMES.get(key, block['name'])
        for kind, title, entries in [('glossary', 'Глоссарий', terms), ('links', 'Ссылки и литература', links)]:
            filename = f'{key}-{kind}.html'
            label = f'{title} · {name}'
            content = guide_body(block, name, kind, entries, module_links(key, kind), CREDIT, LEGAL_LINKS)
            built[filename] = page(f'{label} · {COURSE["title"]}', label, content,
                                   cls=f'guide {kind}-guide', share_path=filename)
    examples = [dict(key=c['key'], title=c['title'], short=c['short'], lead=c['lead'],
                     steps=[[step['lesson'], step['title']] for step in c['steps']]) for c in cases()]
    # Для поиска среди заданий достаточно названий терминов без ссылок на определения.
    terms = {pid: [entry[:2] for entry in entries] for pid, entries in vocabulary.items()}
    search = dict(terms=terms, cases=examples, labs=searchable_labs(),
                  labels={b['key']: b['name'] for b in COURSE['blocks']})
    study = study_pages(COURSE, page, article, progress_catalog(), tasks, search)
    print('Учебные разделы: ' + ', '.join(study))
    built['index.html'] = index_html(vocabulary, tasks, examples)
    first = next(p for b in COURSE['blocks'] for p in ready_pages(b))
    welcome = Template((ROOT / 'engine' / 'start.html').read_text(encoding='utf-8'))
    built['start.html'] = page('Как устроен учебник · Аналитика 101',
                               'Попробуйте задание из первого урока, узнайте, как получить награду, сохранить прогресс и выбрать практику.',
                               welcome.substitute(first=first['file'] + '.html', tasks=len(tasks),
                                                  **{k: len(v) for k, v in lab_catalog().items()}),
                               cls='start', share_path='start.html')
    built['survey.html'] = page('Чего вам не хватает в курсе? · Аналитика 101',
                                'Короткий опрос о том, что помогает учиться и какие дополнительные возможности нужны ученикам.',
                                (ROOT / 'engine' / 'survey.html').read_text(encoding='utf-8'),
                                cls='survey', share_path='survey.html')
    example = next(p for b in COURSE['blocks'] for p in ready_pages(b) if p['id'] == 'bi-11-3')
    built['notebooks.html'] = page('Как учиться с ИИ · Аналитика 101',
                                   'Как пользоваться блокнотами NotebookLM и другими чатами, попросить подсказку и проверить ответ на примере из BI.',
                                   Template((ROOT / 'engine' / 'notebooks.html').read_text(encoding='utf-8')).substitute(
                                       example=example['file'] + '.html'),
                                   cls='notebooks', share_path='notebooks.html')
    built['curators.html'] = curators_html()
    comparison, evidence = outcomes.comparison(COURSE, SITE_URL)
    built['outcomes.html'] = page('Чему учит этот учебник · Аналитика 101',
                                   'Какие задачи вы решите в шести модулях, как устроена практика и где понадобится опыт работы в команде.',
                                   comparison, cls='outcomes', share_path='outcomes.html')
    built['privacy.html'] = page('Конфиденциальность · Аналитика 101',
                                 'Какие данные остаются в браузере, что хранится в облаке и как удалить свои данные.',
                                 (ROOT / 'engine' / 'privacy.html').read_text(encoding='utf-8'),
                                 cls='privacy', share_path='privacy.html')
    built['license.html'] = page('Лицензия · Аналитика 101', 'Условия использования учебных материалов и кода курса.',
                                 (ROOT / 'engine' / 'license.html').read_text(encoding='utf-8'),
                                 cls='license', share_path='license.html')
    built['personal.html'] = page('Моё обучение · Аналитика 101', 'Мой маршрут, самопроверка и заметки.',
                                  (ROOT / 'engine' / 'personal.html').read_text(encoding='utf-8'),
                                  cls='personal', short_tasks={
                                      pid: dict(tools=t['tools'], action=t['action'], browser=t['browser'])
                                      for pid, t in tasks.items() if t['level'] == 1})
    files = [p['file'] for b in COURSE['blocks'] for p in ready_pages(b)]
    missing = [f for f in files if not (DIST / 'standalone' / f'{f}.html').exists()]
    if missing:
        raise SystemExit(f'Нет собранных страниц ({len(missing)}): {", ".join(missing[:5])}… — сначала python3 build.py --all')
    lab_head = FAVICON_TAG + '<style>' + (ROOT / 'engine/base.css').read_text(encoding='utf8') + '</style>'
    labs = build_labs(COURSE, lab_head, share_meta, LICENSE_FOOTER)
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir()
    built['download.html'] = download_html(*obsidian.build(SITE, COURSE))
    agent_export.build(SITE, COURSE, tasks)
    shutil.copytree(SITE / 'agents', DIST / 'standalone/agents', dirs_exist_ok=True)
    shutil.copyfile(SITE / 'llms.txt', DIST / 'standalone/llms.txt')
    shutil.copytree(SITE / 'obsidian', DIST / 'standalone/obsidian', dirs_exist_ok=True)
    paths = compact_paths(COURSE)
    decorate = prepare_cloud(SITE, COURSE, {key: p['stages'] for key, p in paths.items()}, lab_catalog())
    for name, text in {**built, **study}.items():
        (SITE / name).write_text(decorate(name, text), encoding='utf-8')
        (DIST / 'standalone' / name).write_text(text, encoding='utf-8')
    (SITE / '.nojekyll').write_text('', encoding='utf-8')
    for folder in (SITE, DIST / 'standalone'):
        design.install(folder)
        if team:
            shutil.copyfile(team_preview.PROGRAM, folder / 'team-program.md')
        install_badges(folder, COURSE, paths, lab_catalog())
        (folder / 'outcomes.csv').write_bytes(evidence)
        shutil.copytree(ROOT / 'engine/labs/files', folder / 'case-files', dirs_exist_ok=True)
        shutil.copyfile(ROOT / 'LICENSE', folder / 'LICENSE.txt')
        shutil.copytree(ROOT / 'LICENSES', folder / 'LICENSES', dirs_exist_ok=True)
        investigations.install(folder, cases())
        for name, text in labs.items():
            (folder / name).write_text(decorate(name, text) if folder == SITE else text, encoding='utf-8')
    for name, text in public_pages(SITE, design, share_meta, FAVICON_TAG):
        (SITE / name).write_text(text, encoding='utf8')
        (DIST / 'standalone' / name).write_text(text, encoding='utf8')
    # The introductory page uses the read-only artwork catalog in both builds.
    shutil.copyfile(SITE / 'design/profile-catalog.js', DIST / 'standalone/design/profile-catalog.js')
    if endpoint():
        (SITE / 'profile.html').write_text(public_profile(design, share_meta, FAVICON_TAG, endpoint()), encoding='utf8')
    print('Практикум и карта знаний: ' + ', '.join(labs))
    shutil.copyfile(FAVICON, SITE / FAVICON.name)
    shutil.copyfile(SHARE_IMAGE, SITE / SHARE_FILENAME)
    # Прежний адрес для ссылок, сохранённых до обновления.
    shutil.copyfile(SHARE_IMAGE, SITE / 'share-preview.png')
    lessons = [(b, t, p) for b in COURSE['blocks'] for t in b['topics'] for p in topic_pages(t)]
    (SITE / 'share').mkdir()
    for block, topic, lesson in lessons:
        cover = lesson_card(block, topic, lesson)
        if cover:
            shutil.copyfile(CARD_DIR / (lesson['id'] + '.png'), SITE / cover[0])
        name = lesson['file'] + '.html'
        text = (DIST / 'standalone' / name).read_text('utf8')
        text = design.lesson(text, block, topic, lesson, FONTS)
        (SITE / name).write_text(decorate(name, text), encoding='utf8')
    if with_materials:
        if not (DIST / 'materials').exists():
            raise SystemExit('Нет dist/materials/ — материалы собираются tools/build_materials.py')
        shutil.copytree(DIST / 'materials', SITE / 'materials', ignore=shutil.ignore_patterns('index.json'))
    size = sum(p.stat().st_size for p in SITE.rglob('*') if p.is_file())
    guides = sum(name.endswith(('-glossary.html', '-links.html')) for name in built)
    print(f'site/: главная, навыки, кураторы, оглавление, справочников {guides}, кабинет, лицензия, конфиденциальность, 404, уроков {len(files)}{", материалы" if with_materials else ", без материалов"}; '
          f'{size / 1048576:.1f} МБ')


if __name__ == '__main__':
    main()
