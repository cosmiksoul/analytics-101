"""Проверка страницы скачивания и содержимого ZIP для Obsidian после сборки сайта."""
from collections import Counter
from html.parser import HTMLParser
import json
import os
from pathlib import Path, PurePosixPath
import re
from zipfile import ZipFile

from learning_paths import compile_paths

ROOT = Path(__file__).resolve().parents[1]
SITE = Path(os.environ.get('A101_SITE', ROOT / 'site'))
BASE = 'https://cosmiksoul.github.io/analytics-101/'
WIKI = re.compile(r'\[\[([^\[\]\n|#]+)(?:[|#][^\n]*?)?\]\]')


class Downloads(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        url = attrs.get('href') or ''
        if tag == 'a' and url.startswith('obsidian/') and url.endswith('.zip'):
            assert 'download' in attrs, url
            self.urls.append(url)


def prose(text):
    # Примеры кода с вложенными списками Python могут выглядеть как вики-ссылки.
    text = re.sub(r'^ *([`]{3,}|~{3,})[^\n]*\n.*?^ *\1[`~]* *$', '', text, flags=re.M | re.S)
    return re.sub(r'`[^`\n]*`', '', text)


def check_vault(url, expected, pages, links):
    with ZipFile(SITE / url) as archive:
        notes = {path: prose(archive.read(path).decode('utf8').replace('\r\n', '\n'))
                 for path in archive.namelist() if path.endswith('.md')}
    assert notes.get('00 Начать здесь.md'), url
    assert notes.get('Глоссарий.md'), url
    terms = {PurePosixPath(p).stem: body for p, body in notes.items() if p.startswith('Термины/')}
    assert terms and terms.keys() == set(WIKI.findall(notes['Глоссарий.md'])) - {'00 Начать здесь'}, url
    names = {PurePosixPath(path).stem for path in notes}
    assert len({name.casefold() for name in names}) == len(notes), (url, 'повтор имени заметки')

    lessons = {}
    for path, text in notes.items():
        missing = {name.strip() for name in WIKI.findall(text)} - names
        assert not missing, (url, path, missing)
        if path.startswith('Учебник/'):
            header = re.match(r'---\n(.*?)\n---\n', text, re.S)
            assert header, (url, path, 'нет метаданных')
            fields = dict(re.findall(r'^(\w+): (.+)$', header[1], re.M))
            pid = fields.get('lesson_id')
            assert pid in pages and pid not in lessons, (url, path, pid)
            mod, source = pages[pid]
            assert path.startswith(f'Учебник/{mod.upper()}/'), (url, path, mod)
            assert fields.get('source') == source, (url, path, source)
            lessons[pid] = path
    assert lessons.keys() == expected, (url, lessons.keys() ^ expected)
    for pid, path in lessons.items():
        glossary = notes[path].split('\n## Глоссарий\n', 1)[1].split('\n## Источники\n', 1)[0]
        for term in WIKI.findall(glossary):
            assert PurePosixPath(path).stem in WIKI.findall(terms[term]), (url, path, term)
        # В конце есть ссылки на соседние уроки. Они не должны скрыть пропуск связи во введении.
        intro = notes[path].split('\n---\n', 2)[1]
        targets = {name.strip() for name in WIKI.findall(intro)}
        for target in links[pid]['before'] + links[pid]['after']:
            if target in lessons:
                assert PurePosixPath(lessons[target]).stem in targets, (url, pid, target)
            else:
                assert f']({pages[target][1]})' in intro, (url, pid, target)
    if 'da-3-2' in lessons:
        assert '\n| --- |' in notes[lessons['da-3-2']], (url, 'таблица в уроке JOIN')


def main():
    course = json.loads((ROOT / 'engine/course.json').read_text(encoding='utf8'))
    links = json.loads((ROOT / 'engine/lesson-links.json').read_text(encoding='utf8'))
    pages, expected = {}, {}
    for block in course['blocks']:
        mod = block['key']
        lessons = {p['id']: (mod, BASE + p['file'] + '.html') for topic in block['topics']
                   for p in topic['pages'] if p.get('file')}
        pages.update(lessons)
        expected[f'obsidian/analytics-101-module-{mod}.zip'] = set(lessons)
    expected['obsidian/analytics-101.zip'] = set(pages)
    routes, _ = compile_paths(course)
    for key, route in routes.items():
        expected[f'obsidian/analytics-101-path-{key}.zip'] = {
            pid for stage in route['stages'] for pid in stage['ids']}

    downloads = Downloads()
    downloads.feed((SITE / 'download.html').read_text(encoding='utf8'))
    actual, wanted = Counter(downloads.urls), Counter(expected.keys())
    assert actual == wanted, (wanted - actual, actual - wanted)
    for url, ids in expected.items():
        check_vault(url, ids, pages, links)
    print(f'Obsidian · проверено архивов {len(expected)}, уроков {len(pages)}')


if __name__ == '__main__':
    main()
