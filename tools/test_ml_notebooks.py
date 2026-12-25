"""Проверка ссылок на блокноты в меню и материалах каждой собранной страницы ML."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from uuid import UUID

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
BASE = 'https://notebook.google.com/notebook/'


class NotebookLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.after_heading = self.in_materials = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id') == 'nlm':
            self.after_heading = True
        classes = attrs.get('class', '').split()
        if tag == 'span' and 'nlm-open' in classes:
            self.in_materials = self.after_heading
        if tag != 'a':
            return
        href = attrs.get('href', '')
        if 'mi-notebook' in classes or self.in_materials or href.startswith(BASE):
            where = 'menu' if 'mi-notebook' in classes else 'materials' if self.in_materials else 'other'
            self.links.append((where, href))

    def handle_endtag(self, tag):
        if tag == 'span':
            self.in_materials = False
        if tag == 'section':
            self.after_heading = False


def check_page(text, filename, url):
    parser = NotebookLinks()
    parser.feed(text)
    parser.close()
    expected = [('materials', url), ('menu', url)]
    if sorted(parser.links) != expected or re.search('блокнот готовится|ссылка появится позже', text):
        raise ValueError(f'{filename} — ожидались две ссылки на {url}, найдены {parser.links}')


def lessons():
    course = json.loads((ROOT / 'engine/course.json').read_text('utf8'))
    topics = next(b['topics'] for b in course['blocks'] if b['key'] == 'ml')
    registry = json.loads((ROOT / 'engine/notebooks.json').read_text('utf8'))
    seen = set()
    for topic in topics:
        key = 'ml-' + topic['n']
        nb = registry[key]
        url = nb['url']
        title = f'Машинное обучение 101 · {topic["n"]} · {topic["name"]} — практикум с ментором'
        if nb['title'] != title or url in seen or url != BASE + str(UUID(url.removeprefix(BASE))):
            raise ValueError(f'{key} — проверьте название и адрес блокнота')
        seen.add(url)
        for page in topic['pages']:
            yield page['file'] + '.html', url


def main():
    pages = list(lessons())
    if len(set(name for name, _ in pages)) != 64 or len(set(url for _, url in pages)) != 15:
        raise ValueError('Ожидалось 64 урока и 15 разных блокнотов ML')
    for filename, url in pages:
        check_page((SITE / filename).read_text('utf8'), filename, url)
    print(f'ML: {len(pages)} урока, 15 блокнотов, {2 * len(pages)} ссылок проверено.')


if __name__ == '__main__':
    main()
