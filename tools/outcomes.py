"""Сверка учебных заданий с профилями GDD. Страница и выгрузка используют одни записи."""
from collections import Counter
import csv
from html import escape
from io import StringIO
import json
from pathlib import Path
from string import Template

from tools.design import NAMES

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'engine' / 'outcomes'
GDD = 'https://understand-digital-data-roles-skills.service.gov.uk/'
# Порядковые номера навыков в таблицах выбранных ступеней профилей.
ROLES = {
    'analyst': ('Associate data analyst', 'data-analyst', 'AAAAAAAAA'),
    'engineer': ('Data engineer', 'data-engineer', 'AWWWAWWWAW'),
    'scientist': ('Associate data scientist', 'data-scientist', 'WWWWWWWW'),
    'mle': ('Senior machine learning engineer', 'machine-learning-engineer', 'PPPPPP'),
    'dev': ('Junior developer', 'software-developer', 'AWWWWWAAA'),
}
LEVELS = {'A': 'Awareness', 'W': 'Working', 'P': 'Practitioner'}
MODES = {'task': 'Задание', 'part': 'Часть навыка', 'example': 'Разбор', 'mention': 'Упоминание'}


def role_url(role):
    return GDD + 'role/' + ROLES[role][1] + '/'


def chart(metric, values, accessible):
    """Два столбца с общей шкалой внутри каждой диаграммы. Внизу — повторные покупки."""
    unit = ' тыс. ₽' if metric == 'revenue' else ''
    scale = 185 / max(map(sum, values))
    parts = [f'<svg class="mix" viewBox="0 0 400 258" role="img" aria-label="{escape(accessible)}">']
    for y in range(35, 221, 37):
        parts.append(f'<path class="grid" d="M8 {y}h384"/>')
    bars = []
    left, right = 54, 260
    heights = [220., 220.]
    for index, name in enumerate(('returning', 'new')):
        start, end = heights
        for i, x in enumerate((left, right)):
            n = values[i][index]
            h = n * scale
            heights[i] -= h
            bars.append(f'<rect class="{name}" x="{x}" y="{heights[i]:.2f}" width="86" height="{h:.2f}"/>'
                        f'<text class="amount" x="{x + 43}" y="{heights[i] + h/2 + 6:.2f}">{n}</text>')
        a, b = heights
        parts.append(f'<path class="{name} ribbon" d="M140 {start:.2f}C196 {start:.2f} 204 {end:.2f} 260 {end:.2f}'
                     f'V{b:.2f}C204 {b:.2f} 196 {a:.2f} 140 {a:.2f}Z"/>')
    for i, x in enumerate((left, right)):
        bars.append(f'<text x="{x+43}" y="{heights[i]-11:.2f}">{sum(values[i])}{unit}</text>'
                    f'<text class="week" x="{x+43}" y="246">{i+1}-я неделя</text>')
    return ''.join(parts + bars) + '</svg>'


def order_mix():
    """Цифры для вводного примера — из того же задания, которое предлагается читателю."""
    folder = ROOT / 'pages' / 'da-12-2' / 'materials'
    with (folder / 'visitors.csv').open(encoding='utf-8', newline='') as f:
        people = {v['user_id']: (v['week'], v['segment']) for v in csv.DictReader(f)}
    orders, revenue = Counter(), Counter()
    with (folder / 'orders.csv').open(encoding='utf-8', newline='') as f:
        for record in csv.DictReader(f):
            key = people[record['user_id']]
            orders[key] += 1
            revenue[key] += int(record['amount'])

    def pairs(series):
        return [(series[w, 'returning'], series[w, 'new']) for w in ('1', '2')]

    if (pairs(orders) != [(120, 40), (50, 120)] or pairs(revenue) != [(240000, 40000), (100000, 120000)]
            or len(orders) != 4):
        raise ValueError('Изменились данные DA 12.2. Обновите текст и подписи к диаграммам на outcomes.html')
    return pairs(orders), [(a // 1000, b // 1000) for a, b in pairs(revenue)]


def comparison(course, site_url):
    modules = json.loads((SOURCE / 'modules.json').read_text(encoding='utf-8'))
    ready = {b['key'] for b in course['blocks'] if b['ready']}
    if ready != set(modules):
        raise ValueError(f'Проверьте модули в сверке навыков: {sorted(ready ^ set(modules))}')
    with (SOURCE / 'skills.psv').open(encoding='utf-8', newline='') as src:
        rows = list(csv.DictReader(src, delimiter='|'))
    lessons = {p['id']: p for b in course['blocks'] if b['ready'] for t in b['topics']
               for p in t['pages'] if p.get('file')}
    export = StringIO()
    table = csv.writer(export, delimiter=';')
    table.writerow(['Модуль', 'Профиль GDD', '№ навыка в профиле', 'Ориентир в профиле, не оценка ученика',
                    'Навык', 'Формат', 'Урок', 'Название', 'Дополнительный урок', 'Пример', 'Граница практики',
                    'Урок в учебнике', 'Задание', 'Профиль в справочнике'])
    menu, panels, cases = [], [], []
    seen = set()

    def lesson_link(pid):
        lesson = lessons[pid]
        return (f'<a href="{lesson["file"]}.html">Урок {lesson["num"]} · '
                f'{escape(lesson["short"])}<i data-icon="right"></i></a>')

    for key, module in modules.items():
        name = escape(NAMES[key])
        menu.append(f'<a href="#{key}"><i data-volume="{key}"></i><span>{escape(module["short"])}</span>'
                    f'<b>{key.upper()}</b></a>')
        sources = ' и '.join(f'<a href="{role_url(role)}" lang="en">{ROLES[role][0]}</a>'
                             for role in module['roles'])
        skills = []
        for row in (r for r in rows if r['module'] == key):
            pid, role, number = row['lesson'], row['role'], int(row['skill'])
            profile, _, levels = ROLES[role]
            ref = (key, role, number)
            if (ref in seen or role not in module['roles'] or not 1 <= number <= len(levels)
                    or levels[number-1] != row['level'] or not pid.startswith(key + '-')):
                raise ValueError(f'Проверьте сверку {ref}, {pid}')
            seen.add(ref)
            lesson = lessons[pid]
            mode = row['mode']
            task = ''
            link = ''
            if mode in ('task', 'part'):
                if not (ROOT / 'pages' / pid / 'materials' / 'practice.md').is_file():
                    raise ValueError(f'Нет задания {pid}')
                task = f'practice.html#{pid}'
                link = f'<a href="{task}">К заданию<i data-icon="right"></i></a>'
            level = LEVELS[row['level']]
            optional = 'Дополнительный урок · ' if lesson.get('optional') else ''
            table.writerow([NAMES[key], profile, number, level, row['name'], MODES[mode], f"{key.upper()} {lesson['num']}",
                            lesson['title'], 'Да' if optional else 'Нет', row['evidence'], row['limit'],
                            site_url + lesson['file'] + '.html', site_url + task if task else '', role_url(role)])
            skills.append(f'''<details class="skill">
              <summary><span>{escape(row['name'])}</span><small class="{mode}">{MODES[mode]}</small><i data-icon="plus"></i></summary>
              <div><p>{escape(row['evidence'])}</p><p class="limit">{escape(row['limit'])}</p>
                <div class="refs">{lesson_link(pid)}{link}</div>
                <small>{optional}Ориентир · <a href="{role_url(role)}" lang="en">{profile}</a> · навык {number} · <span lang="en">{level}</span></small>
              </div></details>''')
        panels.append(f'''<article class="profile" id="{key}" aria-labelledby="name-{key}">
            <h3 id="name-{key}">{name}</h3>
            <p class="lead">{escape(module['lead'])}</p>
            {''.join(skills)}
            <p class="source">{escape(module['scope'])} <span>Источник · {sources}</span></p>
            <a class="forward" href="course.html#{key}">Оглавление модуля<i data-icon="right"></i></a>
          </article>''')
        case = module['case']
        if not case['lesson'].startswith(key + '-'):
            raise ValueError(case['lesson'])
        cases.append(f'''<details class="decision">
          <summary><span class="code {key}">{key.upper()}</span><span>{escape(case['title'])}</span><i data-icon="plus"></i></summary>
          <div><p>{escape(case['task'])}</p><p><strong>Как поступить.</strong> {escape(case['answer'])}</p>
          <div class="refs">{lesson_link(case['lesson'])}</div></div></details>''')
    for key, module in modules.items():
        for role in module['roles']:
            expected = {1, 2, 6} if role == 'dev' else set(range(1, len(ROLES[role][2]) + 1))
            if {n for k, r, n in seen if k == key and r == role} != expected:
                raise ValueError(f'Неполная сверка {key}, {role}')
    if len(seen) != len(rows):
        raise ValueError('Есть строки сверки без модуля')
    orders, revenue = order_mix()
    data = dict(menu=''.join(menu), panels=''.join(panels), cases=''.join(cases), gdd=GDD, count=len(rows),
                first=lessons['da-1-1']['file'], memo=lessons['da-12-2']['file'], report=lessons['bi-12-2']['file'],
                revenue=chart('revenue', revenue,
                              'Выручка в тысячах рублей. Вернувшиеся покупатели — 240 и 100, новые — 40 и 120.'),
                orders=chart('orders', orders,
                             'Заказы. Вернувшиеся покупатели — 120 и 50, новые — 40 и 120.'))
    body = Template((SOURCE / 'page.html').read_text(encoding='utf-8')).substitute(data)
    return body, export.getvalue().encode('utf-8-sig')
