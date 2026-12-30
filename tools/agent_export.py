"""Публичные Markdown и JSON для агентов. Одни и те же файлы на сайте и внутри ZIP."""
import html
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from build import SITE_URL
from tools.design import NAMES
from tools.learning_paths import compile_paths
from tools.obsidian import LICENSE, definitions, lesson_markdown

ROOT = Path(__file__).resolve().parents[1]
BASE = SITE_URL + 'agents/'
PACKAGE = 'analytics-101-agents.zip'


def exercise(pid, task):
    # Общие наборы данных отделены от архивов уроков, в которых встречаются ответы.
    return dict(action=task['action'], result=task['result'], tools=task['tools'],
                browser=task['browser'], url=SITE_URL + 'practice.html#' + pid,
                datasets=[SITE_URL + href for _, href in task['downloads']
                          if href.startswith('materials/data-') and href.endswith('.zip')])


def metadata(row, markdown):
    # В кабинете хранится короткий идентификатор раздела, в Markdown — полный заголовок.
    article = (ROOT / 'pages' / row['id'] / 'article.html').read_text('utf8')
    renamed = {'brief':'Вводное занятие', 'check':'Вопросы для самопроверки',
               'materials':'Практика к уроку', 'glossary':'Глоссарий', 'sources':'Источники'}
    sections = {}
    for key, raw in re.findall(r'<h2 id="([\w-]+)"[^>]*>(.*?)</h2>', article, re.S):
        raw = re.sub(r'<span class="sn">.*?</span>', '', raw)
        heading = ' '.join(html.unescape(re.sub(r'<[^>]+>', '', raw)).split())
        title = renamed.get(key, heading)
        if key == 'materials' or '\n## ' + title + '\n' in markdown + '\n':
            sections[key] = title
    return (f'---\nlesson_id: {row["id"]}\nsource: {row["page_url"]}\n'
            f'sections: {json.dumps(sections, ensure_ascii=False)}\n---')


def lesson_text(row, markdown, pages):
    practice = row['practice']
    blocks = [metadata(row, markdown), markdown, '## Практика к уроку', practice['action'], practice['result'],
              f'[Открыть задание]({practice["url"]})']
    for dataset in practice['datasets']:
        blocks.append(f'[Общие данные задания · {dataset.split("/")[-1]}]({dataset})')
    for field, label in [('before', 'Перед чтением'), ('after', 'Дальше по теме')]:
        if row[field]:
            items = [f'- [{pages[pid]["title"]}]({pid}.md)' for pid in row[field]]
            blocks.extend(['## ' + label, '\n'.join(items)])
    blocks.extend([f'[{row["id"]} · Урок на сайте]({row["page_url"]})', '---', LICENSE])
    return '\n\n'.join(blocks)


def entrypoint(index):
    lines = ['# ' + index['title'], '',
             '> Учебник по аналитике на русском языке. Для отдельной темы откройте оглавление модуля и один урок в Markdown.',
             '', '## С чего начать', '',
             f'- [Как заниматься с учеником]({BASE}AGENTS.md)',
             f'- [Каталог уроков, терминов, связей, заданий и маршрутов]({BASE}index.json)',
             f'- [Пример урока про JOIN]({BASE}lessons/da-3-2.md)',
             f'- [Весь учебник для работы с локальными файлами]({BASE}{PACKAGE})',
             '', '## Модули', '']
    for mod in index['modules']:
        lines.append(f'- [{mod["title"]}]({BASE}{mod["path"]})')
    lines.extend(['', '## Маршруты', ''])
    for route in index['routes']:
        lines.append(f'- [{route["title"]}]({BASE}{route["path"]})')
    lines.extend(['', LICENSE, ''])
    return '\n'.join(lines)


def build(site, course, tasks):
    folder = site / 'agents'
    folder.mkdir(exist_ok=True)
    links = json.loads((ROOT / 'engine/lesson-links.json').read_text('utf8'))
    routes, _ = compile_paths(course)
    pages = {p['id']: p for b in course['blocks'] for t in b['topics']
             for p in t['pages'] if p.get('file')}
    index = dict(schema_version=1, title=course['title'], language='ru', site_url=SITE_URL,
                 guide_url=BASE + 'AGENTS.md', license={'content':'CC BY-NC-SA-4.0', 'code':'MIT'},
                 modules=[], routes=[], lessons=[])
    with ZipFile(folder / PACKAGE, 'w') as archive:
        def publish(name, content):
            data = (content.rstrip() + '\n').encode('utf8')
            target = folder / name
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(data)
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)

        for block in course['blocks']:
            key = block['key']
            mod = dict(id=key, title=NAMES[key], path=f'modules/{key}.md', chapters=[])
            outline = ['# ' + mod['title']]
            for topic in block['topics']:
                lessons = [p for p in topic['pages'] if p.get('file')]
                if not lessons:
                    continue
                mod['chapters'].append(dict(number=topic['n'], title=topic['name'], ids=[p['id'] for p in lessons]))
                outline.append('## ' + topic['n'] + '. ' + topic['name'])
                listing = []
                for p in lessons:
                    pid = p['id']
                    path = f'lessons/{pid}.md'
                    text = lesson_markdown(p)
                    glossary = text.split('\n## Глоссарий\n', 1)[1].split('\n## Источники\n', 1)[0]
                    terms = [term for term, _, _ in definitions(glossary, pid)]
                    row = dict(id=pid, module=key, chapter=topic['n'], number=p['num'], title=p['title'],
                               minutes=p['minutes'], optional=bool(p.get('optional')), terms=terms,
                               path=path, markdown_url=BASE + path, page_url=SITE_URL + p['file'] + '.html',
                               before=links[pid]['before'], after=links[pid]['after'], practice=exercise(pid, tasks[pid]))
                    index['lessons'].append(row)
                    listing.append(f'- [{p["num"]} {p["title"]}](../{path}) · {p["minutes"]} мин · {pid}')
                    publish(path, lesson_text(row, text, pages))
                outline.append('\n'.join(listing))
            if mod['chapters']:
                index['modules'].append(mod)
                publish(mod['path'], '\n\n'.join([*outline, '---', LICENSE]))
        guide = [(ROOT / 'engine/agent-guide.md').read_text('utf8').strip(), '## Маршруты']
        for key, route in routes.items():
            path = f'routes/{key}.md'
            stages = [dict(title=s['title'], ids=s['ids']) for s in route['stages']]
            index['routes'].append(dict(id=key, title=route['title'], path=path, stages=stages))
            guide.append(f'[{route["title"]}]({path}) — {route["lead"]}')
            outline = ['# ' + route['title'], route['lead']]
            for i, stage in enumerate(stages, 1):
                outline.append(f'## {i}. {stage["title"]}')
                outline.append('\n'.join(f'- [{pid} · {pages[pid]["title"]}](../lessons/{pid}.md) · '
                                         f'{pages[pid]["minutes"]} мин' for pid in stage['ids']))
            publish(path, '\n\n'.join([*outline, f'[Маршрут на сайте]({SITE_URL}paths.html#{key})', '---', LICENSE]))
        publish('AGENTS.md', '\n\n'.join([*guide, '---', LICENSE]))
        publish('index.json', json.dumps(index, ensure_ascii=False, indent=2))
    (site / 'llms.txt').write_bytes(entrypoint(index).encode('utf8'))
