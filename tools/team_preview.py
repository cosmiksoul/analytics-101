"""Страница просмотра модуля TEAM. План берётся из той же программы, что и оглавление."""
from html import escape
from pathlib import Path
import re
from string import Template

ROOT = Path(__file__).resolve().parents[1]
PROGRAM = ROOT / 'programs' / '09 Программа — Аналитик в команде.md'
UI = ROOT / 'engine' / 'team'
FIELDS = ['Время', 'Задача', 'Ход урока', 'Сцена', 'Опыт', 'Самостоятельная работа', 'Проверка', 'Типичная ошибка']


def label(text, name):
    return re.search(r'^\*\*' + re.escape(name) + r'\.\*\* (.+)$', text, re.M)[1]


def lesson(plan, row):
    num, title, body = row
    if (num, title) != (plan['num'], plan['plan']):
        raise ValueError(f'План {num} расходится с оглавлением')
    fields = dict(re.findall(r'^- (.+?)\. (.+)$', body, re.M))
    if list(fields) != FIELDS:
        raise ValueError(f'Неполный план урока {num}')
    time = int(fields.pop('Время').split()[0])
    if plan.get('minutes', time) != time:
        raise ValueError(f'Проверьте время в уроке {num}')
    text = ''.join(f'<dt>{escape(k)}</dt><dd>{escape(v)}</dd>' for k, v in fields.items())
    links = ''
    caption = escape(title)
    if slug := plan.get('file'):
        caption = f'<a href="{slug}.html">{caption}</a>'
        links = (f'<div class="tp-links"><a class="btn accent small" href="{slug}.html">Открыть урок →</a>'
                 f'<a href="materials/{slug}.zip" download>Материалы урока ↓ ZIP</a></div>')
    return time, (f'<details class="tp-plan" id="lesson-{num.replace(".", "-")}">'
                  f'<summary><span class="tp-idx">{num}</span><strong>{caption}</strong>'
                  f'<small>{time} мин · План</small><i aria-hidden="true"></i></summary>'
                  f'<dl>{text}</dl>{links}</details>')


def render(block):
    src = PROGRAM.read_text('utf8')
    sections = re.split(r'^## (\d\d) · (.+)$', src, flags=re.M)
    intro = sections[0]
    nav, chapters = [], []
    total = 0
    for topic, code, name, body in zip(block['topics'], sections[1::3], sections[2::3], sections[3::3], strict=True):
        if (code, name) != (topic['n'], topic['name']):
            raise ValueError('Обновите оглавление TEAM из программы')
        number = int(code)
        rows = re.findall(r'^\*\*Страница (\d+\.\d+) · (.+?)\*\*\n(.*?)(?=^\*\*|\Z)', body, re.M | re.S)
        items = [lesson(p, row) for p, row in zip(topic['pages'], rows, strict=True)]
        if len(items) != 3:
            raise ValueError(f'Глава {code} — ожидается три плана')
        minutes = sum(m for m, _ in items)
        total += minutes
        state = 'Уроки и планы' if all(p.get('file') for p in topic['pages']) else 'Планы'
        refs = ' · '.join(f'<a href="{escape(url)}" target="_blank" rel="noopener">{escape(title)}</a>'
                          for title, url in re.findall(r'\[(.+?)\]\((https://[^)]+)\)', label(body, 'Источники')))
        nav.append(f'<a href="#ch{number}"><span>{code}</span>{escape(name)}</a>')
        chapters.append(f'''<section class="tp-ch" id="ch{number}" aria-labelledby="heading-{number}">
          <div class="tp-kicker">Глава {code} · {minutes} мин <span>{state}</span></div>
          <h3 id="heading-{number}">{escape(name)}</h3>
          <p>{escape(label(body, "Для читателя"))}</p>
          <p class="tp-out"><b>Результат</b> {escape(label(body, "Результат"))}</p>
          {"".join(markup for _, markup in items)}
          <details class="tp-refs"><summary>Термины, связи и источники</summary>
          <p>{escape(label(body, "Ключевые слова"))}</p><p>{escape(label(body, "Связи"))}</p>
          <div>{refs}</div></details>
        </section>''')
    if len(chapters) != 6 or total != 360:
        raise ValueError('Сверьте объём модуля с введением')
    info = []
    for title, content in re.findall(r'^### (.+?)\n(.*?)(?=^### |\Z)', intro, re.M | re.S):
        if title == 'Как читать планы':
            continue
        lines = [escape(row) for row in content.strip().split('\n\n')]
        if lines[0].startswith('- '):
            lines[0] = '<ul>' + ''.join('<li>' + s[2:] + '</li>' for s in lines[0].splitlines()) + '</ul>'
        info.append('<details><summary>' + escape(title) + '</summary>' + ''.join(
            line if line.startswith('<ul>') else f'<p>{line}</p>' for line in lines) + '</details>')
    links = {f'url{i}': p['file'] + '.html' for i, p in enumerate(block['topics'][0]['pages'], start=1)}
    return Template((UI / 'preview.html').read_text('utf8')).substitute(
        **links, chapters='\n'.join(chapters), nav='\n'.join(nav), info='\n'.join(info),
        start=escape(label(intro, 'Как начать')))
