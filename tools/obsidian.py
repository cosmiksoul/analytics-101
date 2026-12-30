"""Статические ZIP для Obsidian. Сборка читает только опубликованные материалы курса."""
from collections import defaultdict
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from build import CREDIT, SITE_URL
from tools.design import NAMES
from tools.learning_paths import compile_paths
from tools.md_tables import format_tables

ROOT = Path(__file__).resolve().parents[1]
START = '00 Начать здесь'
GLOSSARY = 'Глоссарий'
TERM = re.compile(r'^- \*\*(.+?)\*\*(?: \((.*?)\))? — (.+)$')
LICENSE = (f'{CREDIT} · [Аналитика 101]({SITE_URL})\n\n'
           'Материалы [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). '
           f'Код [MIT]({SITE_URL}LICENSES/MIT.txt).')


def filename(title):
    # Обложка, оглавление и термины используют короткие имена ссылок во всём хранилище.
    # Служебные символы Obsidian и Windows не должны попадать в пути.
    return re.sub(r'[\\/:*?"<>|#\[\]^%\s]+', ' ', title).strip(' .')


def lesson_name(mod, page):
    return filename(f'{mod.upper()} {page["num"]} {page["title"]}')


def wiki(name, label=None):
    return f'[[{name}|{label}]]' if label and name != label else f'[[{name}]]'


def term_file(term):
    # На Windows и macOS имена этих разных понятий совпали бы.
    return 'Термин ' + filename({'range': 'range (Python)', 'RANGE': 'RANGE (SQL)'}.get(term, term))


def safe_text(text):
    # В абзацах df[["a", "b"]] и %%timeit похожи на вики-ссылку и комментарий.
    parts = text.split('```')
    for i in range(0, len(parts), 2):
        parts[i] = parts[i].replace('[[', r'\[\[').replace('%%', r'\%\%')
    return '```'.join(parts)


def lesson_markdown(page):
    """Общее содержание урока для Obsidian и ИИ-агентов, без выходных данных."""
    slug = page['file']
    path = ROOT / 'dist/materials' / slug / (slug + '.md')
    text = path.read_text(encoding='utf8').strip()
    markup = (ROOT / 'pages' / page['id'] / 'article.html').read_text(encoding='utf8')
    text = format_tables(markup, text)
    if text.startswith('# ' + page['title'] + '\n') and '\n## Глоссарий\n' in text:
        # Издания до добавления подписи не содержат подвала.
        if text.endswith('LICENSES/MIT.txt).'):
            text = text.rsplit('\n---\n', 1)[0].rstrip()
        return text
    raise ValueError(f'{path}: обновите Markdown урока через tools/export_md_all.py')


def definitions(glossary, slug):
    for line in glossary.strip().splitlines():
        match = TERM.fullmatch(line)
        if not match:
            raise ValueError(f'{slug}: не удалось прочесть определение {line!r}')
        yield match.groups()


def read_lesson(page):
    intro, rest = lesson_markdown(page).split('\n## Глоссарий\n', 1)
    glossary, sources = rest.split('\n## Источники\n', 1)
    return safe_text(intro), list(definitions(glossary, page['file'])), safe_text(sources.strip())


def archive(path, entries):
    # Одинаковые исходники дают одинаковую выгрузку независимо от времени сборки.
    names = set()
    with ZipFile(path, 'w') as z:
        for name, body in entries:
            stem = Path(name).stem.casefold()
            if stem in names or not stem:
                raise ValueError(f'{path}: неоднозначная ссылка на {name}')
            names.add(stem)
            z.writestr(ZipInfo(name), body.strip() + '\n', compress_type=ZIP_DEFLATED)
        z.writestr(ZipInfo('Мои заметки/'), b'')


def vault(pages, chapters, lessons, links, selected, routes, title):
    included = set(selected)
    terms = defaultdict(lambda: defaultdict(list))
    modules = defaultdict(lambda: defaultdict(list))

    def link(pid):
        p = pages[pid]
        if pid in included:
            return wiki(p['note'], p['label'])
        return f'[{p["label"]}]({p["url"]}) ↗'

    def listing(ids):
        return '\n'.join('- ' + link(pid) for pid in ids)

    for i, pid in enumerate(selected):
        page = pages[pid]
        mod, chapter = page['module'], chapters[pid]
        modules[mod][chapter].append(pid)
        intro, definitions, sources = lessons[pid]
        heading, body = intro.split('\n', 1)
        content = [f'---\nlesson_id: {pid}\nsource: {page["url"]}\nminutes: {page["minutes"]}\n---',
                   heading, f'{wiki(START, "К началу")} · {wiki(NAMES[mod])} · '
                   f'[Открыть урок]({page["url"]}) · [Материалы]({page["url"]}#materials)']
        for field, caption in [('before', 'Что пригодится перед чтением'), ('after', 'Где это пригодится')]:
            if links[pid][field]:
                content.extend([f'**{caption}**', listing(links[pid][field])])
        content += ['---', body.strip(), '## Глоссарий']
        definitions_md = []
        for term, en, definition in definitions:
            terms[term][en, definition].append(pid)
            english = f' ({en})' if en else ''
            definitions_md.append(f'- {wiki(term_file(term), term)}{english} — {safe_text(definition)}')
        content += ['\n'.join(definitions_md), '## Источники', sources, '---']
        if i:
            content.append('Предыдущий урок · ' + link(selected[i - 1]))
        if i + 1 < len(selected):
            content.append('Следующий урок · ' + link(selected[i + 1]))
        content.append(LICENSE)
        yield f'Учебник/{mod.upper()}/{page["note"]}.md', '\n\n'.join(content)

    external = 'Ссылки со знаком ↗ ведут к урокам на сайте за пределами этой подборки. ' if len(included) < len(pages) else ''
    start = [f'# {title}', f'Уроков в подборке — {len(selected)}. {external}'
             'Анимации описаны по шагам. Интерактивы и файлы заданий доступны по ссылкам в начале урока.',
             '**Начать с первого урока** · ' + link(selected[0])]
    if len(routes) == 1:
        start.extend(['## Этапы маршрута', *route_sections(routes[0], listing)])
    start.append('## Модули и главы')
    for mod, groups in modules.items():
        name = NAMES[mod]
        start.append(wiki(name))
        index = ['# ' + name, wiki(START, 'К началу')]
        for chapter, ids in groups.items():
            index += ['## ' + chapter, listing(ids)]
        yield f'Оглавление/{name}.md', '\n\n'.join(index)

    if len(routes) > 1:
        start.append('## Учебные маршруты')
        for route in routes:
            name = 'Маршрут ' + filename(route['title'])
            start.append(wiki(name, route['title']))
            yield f'Маршруты/{name}.md', '\n\n'.join([
                '# ' + route['title'], route['lead'], wiki(START, 'К началу'), *route_sections(route, listing)])

    start += ['## Как вести конспект',
              'Сохраняйте свои записи в папке «Мои заметки». Чтобы связать конспект с уроком, '
              'введите `[[`, начните писать его название и выберите подходящую страницу. '
              'Перед обновлением учебника сохраните свои записи отдельно.',
              'Все определения собраны в ' + wiki(GLOSSARY, 'глоссарии') +
              '. На странице термина указаны уроки, где он встречается.',
              f'[Выгрузить заметки, закладки и прогресс]({SITE_URL}personal.html#obsidian) можно из кабинета. '
              'Если вы уже добавили их к учебнику, откройте «Из кабинета/00 Моё обучение.md». '
              'Изменения в Obsidian не синхронизируются с учебником.', '---', LICENSE]
    yield START + '.md', '\n\n'.join(start)
    glossary = ['# ' + GLOSSARY, wiki(START, 'К началу')]
    letter = None
    for term in sorted(terms, key=str.casefold):
        if term[0].upper() != letter:
            letter = term[0].upper()
            glossary.append('## ' + letter)
        name = term_file(term)
        glossary.append(wiki(name, term))
        note = ['# ' + term, wiki(GLOSSARY)]
        for (en, definition), ids in terms[term].items():
            note += [((f'**{en}**\n\n' if en else '') + safe_text(definition)), listing(ids)]
        yield f'Термины/{name}.md', '\n\n'.join(note)
    yield GLOSSARY + '.md', '\n\n'.join(glossary)


def route_sections(route, listing):
    for i, stage in enumerate(route['stages'], 1):
        yield f'## {i}. {stage["title"]}'
        yield listing(stage['ids'])


def build(site, course):
    folder = site / 'obsidian'
    folder.mkdir(exist_ok=True)
    pages, chapters = {}, {}
    for block in course['blocks']:
        mod = block['key']
        for topic in block['topics']:
            for p in topic['pages']:
                if p.get('file'):
                    label = f'{mod.upper()} {p["num"]} {p["title"]}'
                    pages[p['id']] = dict(p, module=mod, note=lesson_name(mod, p), label=label,
                                          url=SITE_URL + p['file'] + '.html')
                    chapters[p['id']] = topic['n'] + '. ' + topic['name']
    lessons = {pid: read_lesson(p) for pid, p in pages.items()}
    links = json.loads((ROOT / 'engine/lesson-links.json').read_text('utf8'))
    routes, _ = compile_paths(course)

    def write(key, title, selected, plans=()):
        path = folder / ('analytics-101' + ('-' + key if key else '') + '.zip')
        archive(path, vault(pages, chapters, lessons, links, selected, plans, title))
        return (key, title, len(selected), 'obsidian/' + path.name, path.stat().st_size)

    full = write('', course['title'], list(pages), list(routes.values()))
    modules = [write('module-' + mod, NAMES[mod], [k for k, p in pages.items() if p['module'] == mod])
               for mod in dict.fromkeys(p['module'] for p in pages.values())]
    paths = [write('path-' + key, route['title'], [pid for stage in route['stages'] for pid in stage['ids']], [route])
             for key, route in routes.items()]
    return full, modules, paths
