"""Справочники модулей. Используем те же определения и сноски, которые получает читатель."""
import ast
import html
import re
from collections import defaultdict
from html import escape as esc
from urllib.parse import urlsplit


# page.js содержит литерал glossary или ссылку на const GL (урок о JOIN).
# Читаем только строковые поля объекта. Не исполняем код урока при сборке.
START = re.compile(r'''(?:\bglossary|["']glossary["'])\s*:\s*''')
STRING = r""""(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'"""
KEY = rf'''(?:{STRING}|[\w$-]+)'''
ENTRY = re.compile(rf'''\s*({KEY})\s*:\s*\{{''')
FIELD = re.compile(rf'''\s*({KEY})\s*:\s*({STRING})\s*,?''')
END = re.compile(r'\s*\}\s*,?')


def literal(value):
    return ast.literal_eval(value) if value[0] in '"\'' else value


def glossary(text, pid):
    start = START.search(text)
    if start and text.startswith('GL', start.end()):
        start = re.search(r'\bconst\s+GL\s*=\s*', text)
    if not start or text[start.end()] != '{':
        raise ValueError(f'{pid} — не найден словарь glossary')
    pos = start.end() + 1
    terms = {}
    while not END.match(text, pos):
        entry = ENTRY.match(text, pos)
        if not entry:
            raise ValueError(f'{pid} — ожидался термин около {text[pos:pos+60]!r}')
        key = literal(entry[1])
        pos = entry.end()
        fields = {}
        while field := FIELD.match(text, pos):
            fields[literal(field[1])] = literal(field[2])
            pos = field.end()
        end = END.match(text, pos)
        if not end or key in terms or not all(fields.get(x) for x in ('t', 'd')):
            raise ValueError(f'{pid} — проверьте поля термина {key} около {text[pos:pos+60]!r}')
        terms[key] = (fields['t'].strip(), fields.get('en', '').strip(), fields['d'].strip())
        pos = end.end()
    if not terms:
        raise ValueError(f'{pid} — пустой глоссарий')
    return terms


def plain(markup):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', markup)).split())


CITATION = re.compile(r'<li\b[^>]*\bid="(src-\d+)"[^>]*>(.*?)</li>', re.S)
LINK = re.compile(r'<a\b[^>]*\bhref="([^"]+)"[^>]*>(.*?)</a>', re.S)


def citations(article, pid):
    seen = set()
    for ref, item in CITATION.findall(article):
        seen.add(ref)
        links = LINK.findall(item)
        if not links:
            yield ref, '', plain(item), ''
        for address, title in links:
            url = html.unescape(address)
            if urlsplit(url).scheme not in ('http', 'https'):
                raise ValueError(f'{pid} — проверьте ссылку {url}')
            # В библиографии бывают несколько ссылок в одной записи.
            context = plain(item)
            name = plain(title)
            if len(links) == 1 and name in context:
                author, rest = context.split(name, 1)
                name = (author + name).strip()
                context = rest.lstrip('. —')
            yield ref, url, name, context
    if not seen or len(seen) != article.count('id="src-'):
        raise ValueError(f'{pid} — проверьте разметку источников')


def collect(block, root, article):
    terms, links = {}, {}
    for topic in block['topics']:
        for p in topic['pages']:
            if not p.get('file'):
                continue
            pid = p['id']
            source = (root / 'pages' / pid / 'page.js').read_text(encoding='utf-8')
            markup = article(pid)
            gl = glossary(source, pid)
            for key, (title, en, definition) in gl.items():
                entry = terms.setdefault(' '.join(title.casefold().split()), (title, defaultdict(list)))
                entry[1][en, definition].append((topic['n'], p, key))
            for ref, url, name, context in citations(markup, pid):
                entry = links.setdefault(url or name, (url, name, []))
                entry[2].append((topic['n'], p, ref, name, context))
    return terms, links


def initial(title):
    letter = title.strip(' .«»()[]_#').upper()[0]
    return letter if letter.isalpha() else '#'


def letter_key(title):
    letter = initial(title)
    rank = 0 if 'А' <= letter <= 'Я' or letter == 'Ё' else 1 if 'A' <= letter <= 'Z' else 2
    return (rank, letter.replace('Ё', 'Е1'), title.casefold())


def origin(n, p, anchor):
    return (f'<a class="origin" data-chapter="{n}" href="{p["file"]}.html#{esc(anchor)}">'
            f'<span>{esc(p["num"])}</span> {esc(p["title"])}</a>')


def term_sections(terms):
    groups = defaultdict(list)
    for title, variants in sorted(terms.values(), key=lambda pair: letter_key(pair[0])):
        body = []
        for (en, definition), uses in variants.items():
            translation = f'<span class="translation">{esc(en)}</span>' if en and en.casefold() != title.casefold() else ''
            lessons = ''.join(origin(n, p, 'term-' + key) for n, p, key in uses)
            body.append(f'<div class="variant">{translation}<p>{esc(definition)}</p>{lessons}</div>')
        groups[initial(title)].append(f'<article class="entry"><h3>{esc(title)}</h3><div>{"".join(body)}</div></article>')
    return groups


def link_sections(links):
    groups = defaultdict(list)
    for url, title, uses in links.values():
        domain = urlsplit(url).netloc.removeprefix('www.')
        if url:
            header = (f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(title)}'
                      '<span aria-hidden="true"> ↗</span></a>')
        else:
            header = esc(title)
        body = []
        for n, p, ref, name, context in uses:
            note = context if title == name else f'{name}. {context}'
            comment = f'<p>{esc(note)}</p>' if note else ''
            body.append(f'<div class="variant">{comment}{origin(n, p, ref)}</div>')
        if len(uses) > 1:
            content = (f'<details class="uses"><summary>Упоминания в уроках '
                       f'<span>({len(uses)})</span></summary>{"".join(body)}</details>')
        else:
            content = body[0]
        groups[domain or 'Издания без ссылки'].append(
            f'<article class="entry"><h3>{header}</h3><div>{content}</div></article>')
    return dict(sorted(groups.items()))


def search_input(title, uid):
    return (f'<label class="find"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/>'
            f'<path d="m16 16 5 5"/></svg><input id="{uid}" type="search" autocomplete="off"'
            f' aria-label="{esc(title)}" placeholder="{esc(title)}"></label>')


def guide_body(block, name, kind, entries, nav, credit, license_link):
    terms = kind == 'glossary'
    groups = term_sections(entries) if terms else link_sections(entries)
    title = 'Глоссарий' if terms else 'Ссылки и литература'
    intro = ('Ищите термин по русскому или английскому названию. Ссылка под определением ведёт к примеру в уроке.'
             if terms else 'Источники сгруппированы по сайтам. Название материала открывает его в новой вкладке, а название урока ведёт к сноске.')
    search = 'Термин или определение' if terms else 'Название, сайт или тема'
    options = ''.join(f'<option value="{t["n"]}">{t["n"]} · {esc(t["name"])}</option>'
                      for t in block['topics'] if any(p.get('file') for p in t['pages']))
    index, body = [], []
    for i, (label, items) in enumerate(groups.items()):
        index.append(f'<a href="#group-{i}">{esc(label)}</a>')
        body.append(f'<section class="group" id="group-{i}"><h2>{esc(label)}</h2>{"".join(items)}</section>')
    jumps = f'<nav class="letters" aria-label="Алфавит">{"".join(index)}</nav>' if terms else ''
    counter = 'Термины' if terms else 'Источники'
    return f'''<div class="guide-head" id="top">
  <a class="back" href="course.html#{block['key']}">← {esc(name)}</a>
  {nav}
</div>
<h1>{title}</h1>
<p class="intro">{intro}</p>
<div id="filters"></div>
<div class="guide-tools">
  <div class="filter-row">{search_input(search, 'guideQuery')}
    <select id="chapter" aria-label="Фильтр по главе"><option value="">Все главы</option>{options}</select>
  </div>
  <div class="filter-status"><span>{counter} <output id="found">{len(entries)}</output></span>
    <button id="clearGuide" type="button" hidden>Сбросить фильтры</button>
    <a href="#top">К началу ↑</a>
  </div>
</div>
{jumps}
<p class="empty" id="noEntries" hidden>Ничего не найдено. Измените запрос или выберите другую главу.</p>
{"".join(body)}
<footer class="foot"><span>{credit}</span><a href="course.html#{block['key']}">Оглавление модуля</a>{license_link}<a href="#top">К началу ↑</a></footer>'''
