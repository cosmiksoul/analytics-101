"""Проверка ссылок на блокноты AI в меню и материалах всех уроков модуля."""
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
    topics = next(b['topics'] for b in course['blocks'] if b['key'] == 'ai')
    registry = json.loads((ROOT / 'engine/notebooks.json').read_text('utf8'))
    seen = {v.get('url') for key, v in registry.items() if isinstance(v, dict) and not key.startswith('ai-')}
    if {k for k in registry if k.startswith('ai-')} != {'ai-' + t['n'] for t in topics}:
        raise ValueError('Номера блокнотов AI не совпадают с номерами тем')
    for topic in topics:
        key = 'ai-' + topic['n']
        title = f'AI-инженерия 101 · {topic["n"]} · {topic["name"]} — практикум с ментором'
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
    if len(pages) != 64 or len({p[0] for p in pages}) != 64 or len({p[1] for p in pages}) != 16:
        raise ValueError('Ожидалось 64 урока и 16 разных блокнотов AI')
    for filename, url, title in pages:
        verify((ROOT / 'site' / filename).read_text('utf8'), filename, url, title)
    print(f'AI: {len(pages)} урока, 16 блокнотов, {2 * len(pages)} ссылок проверено.')


if __name__ == '__main__':
    main()
