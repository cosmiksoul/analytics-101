"""Связанные разделы курса. Сборка не обращается к внешним тренажёрам и не требует Node."""
import html
import json
import re
from functools import lru_cache

from tools import design, investigations
from tools.lab_data import LAB, workbook
from tools.lab_sql import TASKS

TITLES = {'sql': 'SQL в Warpbook', 'ltv': 'Калькулятор LTV', 'cases': 'Сквозные кейсы', 'map': 'Карта знаний'}
ICONS = {
    'ltv': 'M2 3v14h16M5 13l4-5 3 2 6-7m-5 0h5v5',
    'sql': 'M3 5l6 5-6 5M10 16h7',
    'cases': 'M2 5h6l2 2h8v10H2zM5 5V3h9v4',
    'map': 'M7 5L2 7v11l5-2 6 2 5-2V5l-5 2zM7 5v11m6 2V7',
}


def contents(name):
    return (LAB / name).read_text(encoding='utf-8')


@lru_cache(maxsize=1)
def cases():
    return json.loads(contents('cases.json'))


@lru_cache(maxsize=1)
def ltv():
    return json.loads(contents('ltv.json'))


def lab_catalog():
    """Проверяем файл прогресса по тем же заданиям, которые видит ученик."""
    return {'sql': [t['id'] for t in TASKS],
            'ltv': [t['id'] for t in ltv()['tasks']],
            'investigations': list(investigations.TOPICS),
            'cases': {c['key']: len(c['steps']) for c in cases()}}


def searchable_labs():
    """Названия и прямые ссылки для обоих поисков, без решений и данных тренажёров."""
    groups = []
    for key, tasks, aliases in (
            ('sql', TASKS, 'SQL Warpbook Ворпбук тренажёр практикум запросы'),
            ('ltv', ltv()['tasks'], 'LTV калькулятор тренажёр удержание подписчиков')):
        filename = f'{key}.html'
        groups.append(dict(
            title=TITLES[key], href=filename, aliases=aliases,
            modules=sorted({t['lesson'].split('-')[0] for t in tasks}),
            tasks=[dict(id=t['id'], title=t['title'], lesson=t['lesson'],
                        href=f"{filename}?task={t['id']}") for t in tasks]))
    return groups


def icon(kind):
    return f'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="{ICONS[kind]}"/></svg>'


def lab_nav(current=''):
    links = []
    for key, title in TITLES.items():
        name = title if current else {'sql': 'SQL в Warpbook', 'ltv': 'Калькулятор LTV', 'cases': 'Кейсы', 'map': 'Карта знаний'}[key]
        active = ' aria-current="page"' if key == current else ''
        links.append(f'<a href="{key}.html"{active}>{icon(key)}{name}</a>')
    return '<nav aria-label="Практика и связи" class="lab-nav">' + ''.join(links) + '</nav>'


def lesson_labs(pid):
    links = [f'<a href="map.html?lesson={pid}">На карте знаний</a>']
    task = next((t for t in TASKS if t['lesson'] == pid), None)
    if task:
        links.insert(0, f'<a href="sql.html?task={task["id"]}">SQL в Warpbook</a>')
    lab = next((t for t in ltv()['tasks'] if t['lesson'] == pid), None)
    if lab:
        links.insert(0, f'<a data-ltv-task href="ltv.html?task={lab["id"]}">Практика в калькуляторе LTV</a>')
    for case in cases():
        if any(s['lesson'] == pid for s in case['steps']):
            links.append(f'<a href="cases.html?case={case["key"]}">Кейс «{html.escape(case["title"])}»</a>')
            if case['key'] in investigations.TOPICS:
                links.append(f'<a href="practice.html#book-{case["key"]}">Исследование «{html.escape(case["title"])}» в Warpbook</a>')
    return '<ul class="toc lab-related">' + ''.join('<li>' + a + '</li>' for a in links) + '</ul>'


def build_labs(course, head, social, license_footer):
    lessons, chapters, modules = {}, {}, {}
    for block in course['blocks']:
        key = block['key']
        for topic in block['topics']:
            pages = [p for p in topic['pages'] if p.get('file')]
            if not pages:
                continue
            unit = f"{key}-{int(topic['n'])}"
            modules[key] = design.short_name(block)
            chapters[unit] = dict(name=topic['name'], n=topic['n'], mod=key, lessons=[p['id'] for p in pages])
            for p in pages:
                lessons[p['id']] = dict(title=p['title'], num=p['num'], url=p['file'] + '.html', unit=unit,
                                        mod=key, optional=bool(p.get('optional')))
    edges = [s.split(' ', 2) for s in contents('connections.txt').splitlines() if s.strip()]
    seen = set()
    for a, b, text in edges:
        pair = tuple(sorted((a, b)))
        if pair in seen or not text or lessons[a]['mod'] == lessons[b]['mod']:
            raise ValueError(f'Некорректная связь {pair}')
        seen.add(pair)
    tasks = {t['id']: t for t in TASKS}
    if len(tasks) != len(TASKS) or any(t['lesson'] not in lessons for t in TASKS):
        raise ValueError('Проверьте уроки и коды заданий SQL')
    catalog = lab_catalog()
    if (ltv()['version'] != 1 or not catalog['ltv'] or len(set(catalog['ltv'])) != len(catalog['ltv'])
            or any(not re.fullmatch('[a-z][a-z0-9-]{0,23}', key) or 'ltv-' + key in catalog['cases']
                   for key in catalog['ltv'])
            or any(t['lesson'] not in lessons or not all(t.get(f) for f in ('title', 'prompt', 'hint', 'success', 'experiment'))
                   for t in ltv()['tasks'])):
        raise ValueError('Проверьте версию, коды и уроки заданий LTV')
    for case in cases():
        parts = case['lead'].split('\n')
        if len(parts) != 2 or not all(p.strip() for p in parts):
            raise ValueError(f'Вводные и задачу кейса {case["key"]} разделите переносом строки')
        for filename, label in case.get('files', []):
            if not label or not (LAB / 'files' / filename).is_file():
                raise ValueError(f'Проверьте файл кейса {case["key"]}: {filename}')
        for step in case['steps']:
            if not step.get('finding', '').strip():
                raise ValueError(f'Нет краткого вывода к шагу «{step["title"]}»')
            if step['lesson'] not in lessons or ('task' in step and step['task'] not in tasks):
                raise ValueError(step['title'])
            if 'options' in step and sum(not opt[1] for opt in step['options']) != 1:
                raise ValueError(step['title'])
    # Если опубликованы рекомендации к урокам, добавим к выбранному уроку
    # его прямые переходы. Редакторские пояснения имеют приоритет.
    path = LAB.parent / 'lesson-links.json'
    suggestions = json.loads(path.read_text(encoding='utf8')) if path.exists() else {}
    extra = {}
    for pid, row in suggestions.items():
        if pid not in lessons:
            continue
        related = {other: kind for kind in ('before', 'after') for other in row[kind]
                   if other in lessons and lessons[other]['mod'] != lessons[pid]['mod']
                   and tuple(sorted((pid, other))) not in seen}
        if related:
            extra[pid] = related
    data = {
        'map': dict(chapters=chapters, edges=edges, modules=modules, storage=course['storageKey'], extra=extra),
        'cases': dict(cases=cases(), books={k: v[1] for k, v in investigations.TOPICS.items()}),
        'sql': dict(tasks=TASKS),
        'ltv': ltv(),
    }
    out = {'warpbook.json': json.dumps(workbook([dict(t) for t in TASKS]), ensure_ascii=False, separators=(',', ':'))}
    include = {'map': set(lessons), 'ltv': {t['lesson'] for t in ltv()['tasks']}, 'sql': {t['lesson'] for t in TASKS},
               'cases': {s['lesson'] for c in cases() for s in c['steps']}}
    for key, title in TITLES.items():
        filename = key + '.html'
        name = title + ' · ' + course['title']
        ids = {k: v for k, v in lessons.items() if k in include[key]}
        payload = json.dumps(dict(lessons=ids, **data[key]), ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
        if key == 'ltv':
            out['ltv.json'] = payload
        intro, rest = contents(key + '.html').split('</header>', 1)
        hero = design.intro(key, intro + '</header>')
        trainer_css = contents('trainers.css') if key in ('sql', 'ltv') else ''
        if key != 'map':
            rest = rest.replace('<!--lab-tabs-->', design.practice_nav(key, catalog))
        out[filename] = f'''<!doctype html>
<html lang="ru" data-theme="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(name)}</title>{social(filename, name, title)}{head}
<style>{contents('labs.css')}</style>{design.head(key)}<style>{trainer_css}</style></head>
<body class="lab-page lab-{key}" data-screen="{key}">
{design.NAV}{hero}
<main id="lab" class="lab-wrap">{rest}</main>
<div class="lab-wrap">{license_footer}</div>
{design.FOOT}
<script type="application/json" id="lab-data">{payload}</script>
<script>(() => {{
'use strict';
{contents('common.js')}
{contents('case-figures.js') if key == 'cases' else ''}
{contents(key + '.js')}
}})();</script></body></html>'''
    return out
