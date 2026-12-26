"""Проверка ссылок на блокноты DA в меню и материалах всех уроков модуля."""
from html import unescape
import json
from pathlib import Path
from uuid import UUID

if __package__:
    from .test_ml_notebooks import BASE, check_page
else:
    from test_ml_notebooks import BASE, check_page

ROOT = Path(__file__).resolve().parents[1]


def lessons():
    course = json.loads((ROOT / 'engine/course.json').read_text('utf8'))
    topics = next(b['topics'] for b in course['blocks'] if b['key'] == 'da')
    registry = json.loads((ROOT / 'engine/notebooks.json').read_text('utf8'))
    seen = {v.get('url') for key, v in registry.items() if isinstance(v, dict) and not key.startswith('da-')}
    if {k for k in registry if k.startswith('da-')} != {'da-' + t['n'] for t in topics}:
        raise ValueError('Номера блокнотов DA не совпадают с номерами тем')
    for topic in topics:
        key = 'da-' + topic['n']
        title = ('Аналитика 101 · Итоговый проект DA — практикум с ментором' if key == 'da-12'
                 else f'Аналитика 101 · {topic["n"]} {topic["name"]}')
        nb = registry[key]
        url = nb['url']
        if nb['title'] != title or url in seen or url != BASE + str(UUID(url.removeprefix(BASE))):
            raise ValueError(f'{key} — проверьте название и адрес блокнота')
        seen.add(url)
        for page in topic['pages']:
            yield page['file'] + '.html', url, title


def verify(text, filename, url, title):
    check_page(text, filename, url)
    if title not in unescape(text):
        raise ValueError(f'{filename} — не найдено название блокнота {title}')


def main():
    pages = list(lessons())
    if len(pages) != 46 or len({p[0] for p in pages}) != 46 or len({p[1] for p in pages}) != 12:
        raise ValueError('Ожидалось 46 уроков и 12 разных блокнотов DA')
    project = [url for name, url, _ in pages if name.startswith('da-12-')]
    if len(project) != 3 or len(set(project)) != 1:
        raise ValueError('У трёх уроков итогового проекта должен быть один общий блокнот')
    for filename, url, title in pages:
        verify((ROOT / 'site' / filename).read_text('utf8'), filename, url, title)
    print(f'DA: {len(pages)} уроков, 12 блокнотов, {2 * len(pages)} ссылки проверены.')


if __name__ == '__main__':
    main()
