"""Полнота глоссариев и списков источников после python tools/build_site.py."""
from collections import Counter
import html
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'


def read(path):
    return path.read_text(encoding='utf-8')


def origins(page):
    return Counter(re.findall(r'<a class="origin" [^>]*href="([^"]+)"', page))


def check(block):
    key = block['key']
    glossary = read(SITE / f'{key}-glossary.html')
    references = read(SITE / f'{key}-links.html')
    words, links, citations = Counter(), set(), Counter()
    for chapter in block['topics']:
        for lesson in chapter['pages']:
            if not lesson.get('file'):
                continue
            folder, file = ROOT / 'pages' / lesson['id'], lesson['file']
            text = read(folder / 'article.html')
            out = read(SITE / f'{file}.html')
            for name in ('glossary', 'links'):
                assert out.count(f'href="{key}-{name}.html"') == 2, file
            # Контрольный список терминов независимо берём из мест употребления в тексте.
            for term in set(re.findall(r'data-g="([^"]+)"', text)):
                assert out.count(f'id="term-{term}"') == 1, (file, term)
                words[f'{file}.html#term-{term}'] += 1
            for ref, row in re.findall(r'<li id="(src-\d+)">(.*?)</li>', text, re.S):
                addresses = re.findall(r'href="([^"]+)"', row)
                links.update(html.unescape(u) for u in addresses)
                citations[f'{file}.html#{ref}'] += max(1, len(addresses))
    assert origins(glossary) == words, (key, 'термины')
    assert origins(references) == citations, (key, 'сноски')
    listed = [html.unescape(address) for address in re.findall(r'<h3><a href="([^"]+)"', references)]
    assert len(listed) == len(set(listed)) and set(listed) == links, (key, 'адреса')
    print(key, '·', glossary.count('class="entry"'), 'терминов ·', len(links), 'ссылок ·',
          references.count('class="entry"') - len(links), 'источников без URL')


if __name__ == '__main__':
    for module in json.loads(read(ROOT / 'engine' / 'course.json'))['blocks']:
        if module['ready']:
            check(module)
