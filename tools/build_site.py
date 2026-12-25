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
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from build import (CREDIT, LICENSE_FOOTER, LEGAL_LINKS, SITE_URL, FAVICON, FAVICON_TAG,  # noqa: E402
                   FONTS, SHARE_IMAGE, esc, share_meta, module_links)

from tools.course_labs import build_labs, lab_catalog, lab_nav, cases  # noqa: E402
from tools.module_guides import collect, guide_body, search_input  # noqa: E402

from tools.learning import (shortcuts, study_pages, stage_counts, compact_paths,
                            catalog, practice, task_prompts)  # noqa: E402
from tools.cloud import prepare as prepare_cloud  # noqa: E402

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


PAGES = ('страница', 'страницы', 'страниц')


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


def pills_of(pid):
    return [plain(p) for p in re.findall(r'<span class="pill">(.*?)</span>', article(pid), re.S)]


def ready_pages(block):
    return [p for t in block['topics'] for p in t['pages'] if p.get('file')]


def topic_pages(topic):
    return [p for p in topic['pages'] if p.get('file')]


def page(title, desc, main, nav='', crumbs='', side=None, cls='', *, share_path=None, study_data=None, search_data=None):
    """Обёртка страницы. С side — каркас страниц курса (боковина + колонка чтения), без — простая колонка .wrap."""
    css = (ROOT / 'engine' / 'base.css').read_text(encoding='utf-8') + '\n' + (ROOT / 'engine' / 'site.css').read_text(encoding='utf-8')
    js = (ROOT / 'engine' / 'site.js').read_text(encoding='utf-8')
    data = {'storageKey': COURSE['storageKey']}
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
        data['labs'] = lab_catalog()
        css += '\n' + '\n'.join((ROOT / 'engine' / f).read_text(encoding='utf-8')
                                     for f in ('journal.css', 'personal.css'))
        js = '\n'.join((ROOT / 'engine' / f).read_text(encoding='utf-8')
                       for f in ('route.js', 'journal.js', 'personal.js', 'local-data.js'))
    if cls in ('home', 'personal', 'study paths'):
        js = (ROOT / 'engine/continuation.js').read_text(encoding='utf-8') + '\n' + js
    a101 = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    menu = ('<button type="button" class="btn ghost small menu-btn" id="menuBtn" aria-controls="side" aria-expanded="false">Содержание</button>'
            if side is not None else '')
    top = (f'<header class="top"><div class="top-in">{menu}<a class="brand" href="index.html">{esc(COURSE["title"])}</a>'
           f'<span class="crumbs" id="crumbs">{esc(crumbs)}</span><span class="spacer"></span>{nav}</div></header>\n')
    if cls in ('course', 'personal') or study_data is not None:
        main += '\n' + LICENSE_FOOTER
    if side is not None:
        body = (top + f'<div class="shell {cls}">\n<nav class="side" id="side" aria-label="Оглавление">\n{side}\n</nav>\n'
                f'<main class="main" id="top">\n<article class="article">\n{main}\n</article>\n</main>\n</div>\n'
                '<div class="scrim" id="scrim" hidden></div>\n')
    else:
        body = top + f'<main class="wrap {cls}">\n{main}\n</main>\n'
    social = share_meta(share_path, title, desc) if share_path is not None else ''
    return ('<!doctype html>\n<html lang="ru" prefix="og: https://ogp.me/ns#" data-theme="dark">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            f'{FAVICON_TAG}'
            f'<title>{esc(title)}</title>\n<meta name="description" content="{esc(desc)}">\n{social}{FONTS}\n<style>\n{css}</style>\n'
            '</head>\n<body>\n' + body +
            f'<script>window.A101 = {a101};</script>\n<script>\n{js}</script>\n</body>\n</html>\n')


def notebooks_ready():
    notebooks = json.loads((ROOT / 'engine' / 'notebooks.json').read_text(encoding='utf-8'))
    keys = [f'{b["key"]}-{t["n"]}' for b in COURSE['blocks'] if b['ready'] for t in b['topics'] if topic_pages(t)]
    return all((notebooks.get(k) or {}).get('url', '').strip() for k in keys)


def block_stats(b):
    pages = ready_pages(b)
    total = sum(p.get('minutes') or 0 for p in pages)
    return pages, total


# ---------- главная ----------

# Методика страницы: четыре шага читателя и разделы страницы (порядок разделов — ENGINE.md), для схемы на главной.
STEPS = [
    ('Увидеть', 'Страница начинается с идеи в трёх-четырёх предложениях и сцены: анимация по шагам показывает, '
                'что происходит с данными. Шаги листаются кнопками или стрелками на клавиатуре.',
     ['01 Идея', 'Сцена']),
    ('Потрогать', 'Задача из практики аналитика и вопрос на предсказание перед интерактивом: что получится? Потом параметры '
                  'можно менять руками и сверять догадку с результатом. Дальше — нюансы и ограничения метода.',
     ['02 Задача', '03 Метод', 'Интерактив', 'Нюансы', 'Ограничения']),
    ('Повторить в коде', 'Python и SQL с настоящим выводом, как в ноутбуке: таблицы, числа и графики. В материалах можно скачать исходный код '
                         'и данные для самостоятельной работы.',
     ['Код', 'Материалы']),
    ('Проверить и обсудить', 'Пять-семь вопросов, у каждого ответа есть разбор; ответы сохраняются в браузере. Что осталось '
                             'непонятным, можно уточнить в глоссарии или через кнопку «Обсудить с ИИ».',
     ['Проверь себя', 'Глоссарий', 'Обсудить с ИИ']),
]
SAMPLE_PAGE = 'da-3-2'


def principles(n_pages):
    """Карточки «Что отличает курс»: бесплатно, BYOM, сделано вместе с ИИ, единая методика."""
    boosty = (COURSE.get('boosty') or '').strip()
    support = (f'<a class="btn ghost small" href="{esc(boosty)}" target="_blank" rel="noopener">Поддержать на Boosty</a>' if boosty
               else '<span class="badge">Boosty · ссылка появится позже</span>')
    nb = ('к каждой теме есть блокнот NotebookLM, где ИИ отвечает по тексту курса' if notebooks_ready()
          else 'для части тем уже есть блокноты NotebookLM, где ИИ отвечает по тексту курса')
    cards = [
        ('Бесплатно и без пейвола',
         'Весь курс открыт: автор не продаёт к нему доступ и не собирается закрывать страницы за подписку. '
         'Исходники лежат на GitHub. Если курс помог, автора можно поддержать на Boosty.',
         support),
        ('BYOM: принесите свою модель',
         'У курса нет ментора и куратора, их место занимает ИИ, которым вы уже пользуетесь (BYOM, bring your own model). '
         f'Кнопка «Обсудить с ИИ» копирует промпт с текстом раздела для Claude, ChatGPT или Gemini, а {nb}.',
         ''),
        ('Написан вместе с ИИ',
         'Большую часть текста, сцен и кода сгенерировал ИИ по методике автора, а примеры и расчёты прошли проверку. '
         'Чтобы сообщить об ошибке, выделите фрагмент на странице и нажмите «Предложить исправление». Форму с цитатой '
         'можно отправить через GitHub.',
         f'<a class="btn ghost small" href="{esc(COURSE["repo"])}" target="_blank" rel="noopener">Репозиторий на GitHub</a>'),
        ('Одна страница — одна идея',
         f'Все {count(n_pages, PAGES)} собраны по одному плану: идею показывают сценой, дают потрогать в интерактиве, '
         'повторяют в коде и проверяют вопросами. Из чего состоит этот план — в схеме ниже.',
         '<a class="btn ghost small" href="#method">К схеме методики</a>'),
    ]
    out = []
    for t, d, act in cards:
        out.append(f'  <div class="why"><b>{esc(t)}</b><p>{esc(typo(d))}</p>' + (f'<div class="act">{act}</div>' if act else '') + '</div>')
    return '\n'.join(out)


def join_demo(sp):
    """Превью к примеру страницы: два круга ключей из главной сцены страницы 3.2, по очереди INNER, LEFT, RIGHT и FULL JOIN.
    Шаги переключает site.js, вид шага задаёт CSS по data-k."""
    svg = '''<svg class="vn-svg" viewBox="0 0 320 200" aria-hidden="true" focusable="false"><circle class="cl" cx="112" cy="100" r="78"/><circle class="cr" cx="208" cy="100" r="78"/><path class="lens" d="M160 38.5A78 78 0 0 1 160 161.5A78 78 0 0 1 160 38.5Z"/><text class="lab lab-c" x="34" y="18">customers <tspan>c</tspan></text><text class="lab lab-o" x="286" y="18" text-anchor="end">orders <tspan>o</tspan></text><g class="ch l" transform="translate(60 73)"><rect width="44" height="22" rx="6"/><text x="22" y="15">110</text></g><g class="ch l" transform="translate(60 107)"><rect width="44" height="22" rx="6"/><text x="22" y="15">116</text></g><g class="ch x" transform="translate(138 55)"><rect width="44" height="22" rx="6"/><text x="22" y="15">105</text></g><g class="ch x" transform="translate(138 89)"><rect width="44" height="22" rx="6"/><text x="22" y="15">106</text></g><g class="ch x" transform="translate(138 123)"><rect width="44" height="22" rx="6"/><text x="22" y="15">114</text></g><g class="ch r" transform="translate(216 73)"><rect width="44" height="22" rx="6"/><text x="22" y="15">108</text></g><g class="ch r" transform="translate(216 107)"><rect width="44" height="22" rx="6"/><text x="22" y="15">111</text></g><g class="badge" transform="translate(171 80)"><rect width="24" height="16" rx="8"/><text x="12" y="12">×3</text></g></svg>'''
    return (f'<div class="vn" id="vennDemo" data-k="0" role="img" aria-label="Анимация со страницы {sp["num"]}: ключи customer_id двух таблиц '
            f'разложены по двум кругам, по очереди подсвечены INNER, LEFT, RIGHT и FULL JOIN">\n'
            f'    <div class="vn-hd"><span class="eyebrow">Сцена со страницы {sp["num"]} · <b id="vnKind">ключ customer_id</b></span>'
            f'<b class="vn-t" id="vnTitle">Ключи раскладываются по кругам</b></div>\n'
            f'    {svg}\n'
            f'    <p class="vn-note" id="vnNote">Общих ключей три: 105, 106 и 114. У клиента 106 три заказа, а ключ в круге один</p>\n'
            f'    <div class="vn-hud"><span><b id="vnRows">—</b>строк</span><span><b>3</b>общих ключа</span><span><b id="vnNull">—</b>с NULL</span></div>\n'
            f'  </div>')


def method_flow():
    """Схема методики: четыре шага читателя со стрелками, в каждом — разделы страницы."""
    cells = []
    for i, (t, d, tags) in enumerate(STEPS, 1):
        if i > 1:
            cells.append('  <span class="arr" aria-hidden="true"></span>')
        chips = ''.join(f'<span>{esc(x)}</span>' for x in tags)
        cells.append(f'  <div class="step"><span class="sno">Шаг {i:02d}</span><b>{esc(t)}</b><p>{esc(typo(d))}</p>'
                     f'<div class="tags">{chips}</div></div>')
    return '\n'.join(cells)


CHAPTERS = ('глава', 'главы', 'глав')
LESSONS = ('урок', 'урока', 'уроков')
# Краткая ориентация на главной. Состав и порядок программы всегда берём из course.json.
MODULES = {
    'da': ('Дата аналитика', 'Python, SQL, статистика и A/B-тесты',
           '<path d="M5 31h30M8 26v-5m8 5V15m8 11V19m8 7V9" stroke-width="3"/><path d="m6 15 10-7 8 4 9-8"/>'),
    'bi': ('Визуализация данных и BI', 'Графики, показатели и дашборды',
           '<rect x="4" y="6" width="32" height="28" rx="4"/><path d="M4 23h32M22 23v11M9 17l6-6 7 6 8-7M10 28.5h6"/>'),
    'de': ('Дата инженерия', 'Загрузка, хранение и проверка данных',
           '<ellipse cx="12" cy="10" rx="8" ry="4"/><path d="M4 10v17a8 4 0 0 0 16 0V10M4 18a8 4 0 0 0 16 0M20 20h8V9h5m-5 11v11h5"/>'
           '<circle cx="34" cy="9" r="2"/><circle cx="34" cy="31" r="2"/>'),
    'ml': ('Машинное обучение', 'От выборки до проверки модели в работе',
           '<path d="m5 32 30-24"/><circle cx="9" cy="21" r="2.4"/><circle cx="15" cy="11" r="2.4"/><circle cx="19" cy="31" r="2.4"/>'
           '<circle cx="26" cy="23" r="2.4"/><circle cx="32" cy="16" r="2.4"/>'),
    'ai': ('AI-инженерия', 'Языковые модели, поиск и агенты',
           '<path d="m9 11 8-4m6 0 8 4M9 29l8 4m6 0 8-4M7 16v8m26-8v8M10 14l7 4m6 0 7-4M10 26l7-4m6 0 7 4"/>'
           + ''.join(f'<circle cx="{x}" cy="{y}" r="3"/>' for x, y in ((7,13),(7,27),(20,6),(20,20),(20,34),(33,13),(33,27)))),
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
    name, hint, drawing = MODULES.get(key, (block['name'], '', ''))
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
            rows.append(f'<li><a href="{p["file"]}.html" data-lesson="{p["id"]}" data-terms="{esc(words)}">'
                        f'<span class="lesson-num">{p["num"]}</span><span class="lesson-name">{esc(p["title"])}{opt}</span>'
                        f'<span class="lesson-time">{timing}</span></a></li>')
        chapter_ids = ' '.join(p['id'] for p in tp)
        core_count = sum(not p.get('optional') for p in tp)
        chapters.append(
            f'<details class="unit" id="unit-{key}-{t["n"]}"><summary>'
            f'<span class="unit-num">{t["n"]}</span><span class="unit-name">{esc(t["name"])}</span>'
            f'<span class="unit-meta" data-pages="{chapter_ids}" data-fmt="{{n}} / {{t}}" data-core-empty="{count(core_count, LESSONS)}" data-empty="{count(len(tp), LESSONS)}">{count(len(tp), LESSONS)}</span>'
            f'{CHEVRON}</summary><ol>{"".join(rows)}</ol></details>')
    if not chapters:
        return f'<a class="pending" href="course.html#{key}">{esc(name)} · В работе</a>'
    ids = ' '.join(p['id'] for p in pages)
    return f'''<details class="subject" id="module-{key}" data-key="{key}" data-label="{esc(block['name'])}">
  <summary>
    <svg class="module-art" viewBox="0 0 40 40" aria-hidden="true">{drawing}</svg>
    <span class="subject-name"><strong>{esc(name)}</strong><span>{esc(hint)}</span></span>
    <span class="subject-meta">{route_counts([t for t in block['topics'] if topic_pages(t)], pages)}
      <span class="progress-label" data-pages="{ids}" data-fmt="Пройдено {{n}} из {{t}}" data-hide-zero hidden></span></span>
    {CHEVRON}
  </summary>
  <div class="subject-body">
    <div class="subject-tools"><a href="course.html#{key}">Оглавление модуля</a>
      {module_links(key)}<button type="button" class="open-units" hidden>Все уроки</button>
    </div>
    {"".join(chapters)}
  </div>
</details>'''


CHEVRON = '<svg class="chevron" aria-hidden="true" viewBox="0 0 20 20"><path d="m5 8 5 5 5-5"/></svg>'


def program(vocabulary):
    modules = '\n'.join(program_module(b, vocabulary) for b in COURSE['blocks'])
    return f'''{shortcuts()}
<section id="program" class="program" aria-labelledby="programHeading">
  <div class="program-heading"><h2 id="programHeading">Программа курса</h2>
    <div class="lookup" id="programTools" hidden>
      <button type="button" id="favorites" aria-pressed="false" hidden>Закладки</button>
      {search_input('Урок, термин или задача', 'programQuery')}
    </div>
  </div>
  {route_switch([p for b in COURSE['blocks'] for p in ready_pages(b)])}
  {lab_nav()}
  <div class="search-info" id="searchInfo" hidden><span role="status" id="foundLessons"></span>
    <button type="button" id="clearProgram">Сбросить</button>
  </div>
  <ol id="searchResults" aria-label="Результаты поиска" hidden></ol>
  {modules}
</section>'''


def index_html(vocabulary, tasks):
    ready = [b for b in COURSE['blocks'] if b['ready']]
    da = next(b for b in ready if b['key'] == 'da')
    published = [t for b in ready for t in b['topics'] if topic_pages(t)]
    pages = [p for t in published for p in topic_pages(t)]
    total = sum(p.get('minutes') or 0 for p in pages)
    first = pages[0]
    ids = ' '.join(p['id'] for p in pages)
    mins = [p['minutes'] for p in pages if p.get('minutes')]
    hours = round(total / 60)
# Короткий вход в курс. Вводные материалы и пример урока идут после программы.
    sketch = (ROOT / 'engine' / 'course-sketch.svg').read_text(encoding='utf-8')
    intro = ('Бесплатный интерактивный курс о работе с данными. Учитесь писать запросы на SQL, '
             'строить отчёты и проверять ответы ИИ.')
    hero = f'''<section class="hero">
  <div class="welcome"><h1>{esc(COURSE["title"])}</h1>
    <p class="lead">{esc(typo(intro))}</p>
    <div class="acts">
      <a class="btn accent" id="resume" hidden></a>
      <a class="btn accent" id="start" href="{first["file"]}.html">Начать с первого урока</a>
      <a class="sample-link" id="restart" hidden>С начала урока</a>
      <a class="sample-link" id="previousLesson" hidden>Вернуться к прошлому уроку</a>
      <a class="sample-link" id="sampleLink" href="#sample">Пример урока</a>
    </div>
    <div class="facts">{count(len(ready), ('модуль','модуля','модулей'))} <span class="fact-counts">{route_counts(published, pages)}</span>
      <span id="courseProgress" data-pages="{ids}" data-fmt="Весь курс · {{n}} из {{t}}" data-hide-zero hidden></span>
    </div>
  </div>
  {sketch}
</section>'''

    why = (f'<section class="why-sec" id="about">\n  <p class="eyebrow">Что отличает курс</p>\n'
           f'  <h2 class="sec-h">Открытый курс, который читают вместе с ИИ и правят вместе с читателями</h2>\n'
           f'  <div class="why-grid">\n{principles(len(pages))}\n  </div>\n</section>')

    features = (f'<section class="method" id="method">\n  <p class="eyebrow">Методика</p>\n'
                f'  <h2 class="sec-h">Одна страница — одна идея, разобранная до конца</h2>\n'
                f'  <p class="sec-p">{esc(typo("На каждой странице читатель проходит одни и те же четыре шага: увидеть идею, потрогать её руками, повторить в коде и проверить себя. Разделы страницы идут в этом порядке, поэтому её можно читать подряд, а можно вернуться к нужному шагу из боковины."))}</p>\n'
                f'  <div class="flow">\n{method_flow()}\n  </div>\n</section>')

    sp = next(p for p in pages if p['id'] == SAMPLE_PAGE)
    st = next(t for t in da['topics'] if sp in t['pages'])
    pills = ''.join(f'<span class="pill">{esc(p)}</span>' for p in pills_of(sp['id']))
    sample = (f'<section class="sample-sec" id="sample">\n  <p class="eyebrow">Пример страницы</p>\n'
              f'  <h2 class="sec-h">Так выглядит одна страница курса</h2>\n'
              f'  <div class="sample-row">\n'
              f'  <div class="sample">\n    <p class="eyebrow">{esc(da["name"])} · Тема {st["n"]} · <b>{esc(st["name"])}</b></p>\n'
              f'    <h3><a href="{sp["file"]}.html">{sp["num"]} {esc(sp["title"])}</a></h3>\n'
              f'    <p class="li"><span>Идея:</span> {esc(typo(idea_of(sp["id"])))}</p>\n'
              f'    <p class="lp">{esc(typo(lead_of(sp["id"])))}</p>\n'
              f'    <div class="meta-row">{pills}</div>\n'
              f'    <a class="btn ghost small" href="{sp["file"]}.html">Открыть страницу →</a>\n  </div>\n'
              f'  {join_demo(sp)}\n  </div>\n</section>')

    how = ('<section class="how">\n  <p class="eyebrow">Как читать курс</p>\n  <div class="how-grid">\n'
           f'    <div><b>По порядку или с нужной темы</b><p>{esc(typo("Начните с Python или выберите главу по своей задаче. В каждом модуле есть общий глоссарий и список источников. По ним можно вернуться к нужному месту в уроке."))}</p></div>\n'
           f'    <div><b>{min(mins)}–{max(mins)} минут на урок</b><p>{esc(typo(f"Все доступные уроки можно прочитать примерно за {hours} ч. Время на практику и установку программ стоит заложить отдельно."))}</p></div>\n'
           f'    <div><b>Как сохранить прогресс</b><p>{esc(typo("Без входа прогресс хранится в браузере. Чтобы продолжить на другом устройстве, войдите в «Моё обучение» или перенесите файл через «Прогресс». Заметки и ответы можно перенести только файлом."))}</p></div>\n'
           f'  </div>\n</section>')

    foot = (f'<footer class="foot"><span>{CREDIT}</span>{LEGAL_LINKS}<a href="course.html">Оглавление курса</a></footer>')
    transfer = (ROOT / 'engine' / 'transfer.html').read_text(encoding='utf-8')
    main = '\n'.join([hero, program(vocabulary), why, features, how, sample, foot, transfer])
    nav = '<nav class="home-nav" aria-label="На главной"><a class="to-program" href="#program">Программа</a><a class="to-about" href="#about">О курсе</a><a href="personal.html" class="to-personal">Моё обучение</a><button type="button" class="btn ghost small" data-transfer aria-label="Перенести прогресс">Прогресс</button></nav>'
    examples = [dict(key=c['key'], title=c['title'], short=c['short'], lead=c['lead'],
                     steps=[[step['lesson'], step['title']] for step in c['steps']]) for c in cases()]
    return page(f'{COURSE["title"]} — бесплатный курс о работе с данными', intro, main, nav=nav, cls='home', share_path='',
                search_data=dict(tasks=task_prompts(tasks), cases=examples))


# ---------- оглавление ----------

def course_html():
    chips = ''.join(f'<a href="course.html#{b["key"]}" data-mod="{b["key"]}">{esc(b["name"])}</a>' for b in COURSE['blocks'])
    sides, mods = [], []
    for b in COURSE['blocks']:
        k = b['key']
        name = MODULES.get(k, (b['name'],))[0]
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
                    planned_rows = ''.join(
                        f'<li>{esc(p["num"])} · {esc(p["plan"])}{" · на выбор" if p.get("optional") else ""}</li>'
                        for p in t['pages'])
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
                f'<div class="side-mod" data-mod="{k}" hidden>\n  <h4>Главы модуля</h4>\n  <ul class="toc">\n' + '\n'.join(toc) + '\n  </ul>\n'
                f'  <div class="side-prog"><div class="bar" data-pages="{ids}"><i></i></div>'
                f'<span class="cnt" data-pages="{ids}" data-fmt="Пройдено {{n}} из {{t}}">Пройдено 0 из {len(pages)}</span></div>\n'
                f'  <div class="side-marks" hidden><h4>Закладки</h4><ul class="toc marks"></ul></div>\n</div>')
            mods.append(
                f'<section class="mod" id="m-{k}" data-mod="{k}" data-name="{esc(name)}" hidden>\n'
                f'  <p class="eyebrow">{esc(COURSE["title"])} · <b>Оглавление модуля</b></p>\n  <h1>{esc(name)}</h1>\n'
                + (f'  <p class="lead">{esc(typo(b["lead"]))}</p>\n' if b.get('lead') else '')
                + f'  <div class="meta-row">{route_counts(b["topics"], pages, "pill")}'
                f'{route_text(timing, core_time + " чтения", "pill")}'
                f'<span class="pill prog" data-pages="{ids}" data-fmt="пройдено {{n}} из {{t}}">пройдено 0 из {len(pages)}</span></div>\n'
                f'  {route_switch(pages, short=True)}<p class="route-alert" hidden></p><div class="toc-tools">{module_links(k)}<label><input type="checkbox" class="compact-toggle">Только названия</label></div>\n  <p class="note">{coverage}<a href="personal.html">Моё обучение</a> · <a href="index.html#progress">Перенести на другое устройство</a></p>\n'
                + '\n'.join(cards) + '\n</section>')
        else:
            toc = '\n'.join(f'      <li><span><b class="n">{t["n"]}</b>{esc(t["name"])}</span></li>' for t in b['topics'])
            sides.append(f'<div class="side-mod" data-mod="{k}" hidden>\n  <h4>Главы модуля</h4>\n  <ul class="toc">\n{toc}\n  </ul>\n</div>')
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
    tasks = practice(catalog(COURSE))
    study = study_pages(COURSE, page, article, progress_catalog(), tasks)
    print('Учебные разделы: ' + ', '.join(study))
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
        name = MODULES.get(key, (block['name'],))[0]
        for kind, title, entries in [('glossary', 'Глоссарий', terms), ('links', 'Ссылки и литература', links)]:
            filename = f'{key}-{kind}.html'
            label = f'{title} · {name}'
            content = guide_body(block, name, kind, entries, module_links(key, kind), CREDIT, LEGAL_LINKS)
            built[filename] = page(f'{label} · {COURSE["title"]}', label, content,
                                   nav='<a class="btn ghost small" href="index.html#program">Программа курса</a>',
                                   cls=f'guide {kind}-guide', share_path=filename)
    built['index.html'] = index_html(vocabulary, tasks)
    built['privacy.html'] = page('Конфиденциальность · Аналитика 101',
                                 'Какие данные остаются в браузере, что хранится в облаке и как удалить свои данные.',
                                 (ROOT / 'engine' / 'privacy.html').read_text(encoding='utf-8'),
                                 nav='<a class="back" href="personal.html">Моё обучение</a>',
                                 cls='privacy', share_path='privacy.html')
    built['license.html'] = page('Лицензия · Аналитика 101', 'Условия использования учебных материалов и кода курса.',
                                 (ROOT / 'engine' / 'license.html').read_text(encoding='utf-8'),
                                 nav='<a class="back" href="index.html#program">Программа курса</a>',
                                 cls='license', share_path='license.html')
    built['personal.html'] = page('Моё обучение · Аналитика 101', 'Мой маршрут, самопроверка и заметки.',
                                  (ROOT / 'engine' / 'personal.html').read_text(encoding='utf-8'),
                                  nav='<a class="back" href="index.html#program">Программа курса</a>',
                                  cls='personal')
    files = [p['file'] for b in COURSE['blocks'] for p in ready_pages(b)]
    missing = [f for f in files if not (DIST / 'standalone' / f'{f}.html').exists()]
    if missing:
        raise SystemExit(f'Нет собранных страниц ({len(missing)}): {", ".join(missing[:5])}… — сначала python3 build.py --all')
    lab_head = FAVICON_TAG + FONTS + '<style>' + (ROOT / 'engine/base.css').read_text(encoding='utf8') + '</style>'
    labs = build_labs(COURSE, lab_head, share_meta, LICENSE_FOOTER)
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir()
    decorate = prepare_cloud(SITE, COURSE, stage_counts(COURSE), lab_catalog())
    for name, text in {**built, **study}.items():
        (SITE / name).write_text(decorate(name, text), encoding='utf-8')
        (DIST / 'standalone' / name).write_text(text, encoding='utf-8')
    (SITE / '.nojekyll').write_text('', encoding='utf-8')
    for folder in (SITE, DIST / 'standalone'):
        shutil.copyfile(ROOT / 'LICENSE', folder / 'LICENSE.txt')
        shutil.copytree(ROOT / 'LICENSES', folder / 'LICENSES', dirs_exist_ok=True)
        for name, text in labs.items():
            (folder / name).write_text(decorate(name, text) if folder == SITE else text, encoding='utf-8')
    print('Практикум и карта знаний: ' + ', '.join(labs))
    for image in (FAVICON, SHARE_IMAGE):
        shutil.copyfile(image, SITE / image.name)
    for f in files:
        name = f'{f}.html'
        text = (DIST / 'standalone' / name).read_text('utf8')
        (SITE / name).write_text(decorate(name, text), encoding='utf8')
    if with_materials:
        if not (DIST / 'materials').exists():
            raise SystemExit('Нет dist/materials/ — материалы собираются tools/build_materials.py')
        shutil.copytree(DIST / 'materials', SITE / 'materials', ignore=shutil.ignore_patterns('index.json'))
    size = sum(p.stat().st_size for p in SITE.rglob('*') if p.is_file())
    guides = sum(name.endswith(('-glossary.html', '-links.html')) for name in built)
    print(f'site/: главная, оглавление, справочников {guides}, кабинет, лицензия, конфиденциальность, 404, уроков {len(files)}{", материалы" if with_materials else ", без материалов"}; '
          f'{size / 1048576:.1f} МБ')


if __name__ == '__main__':
    main()
