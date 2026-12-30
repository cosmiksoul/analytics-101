"""Восстанавливаем таблицы, которые pageMd экспортирует отдельными абзацами."""
import html
import re


TABLE = re.compile(r'<table\b[^>]*>(.*?)</table>', re.S)
ROW = re.compile(r'<tr\b[^>]*>(.*?)</tr>', re.S)
CELL = re.compile(r'<t[hd]\b([^>]*)>(.*?)</t[hd]>', re.S)
FENCE = re.compile(r'^ {0,3}(`{3,}|~{3,})[^\n]*\n.*?(?:^ {0,3}\1[ \t]*$|\Z)', re.M | re.S)


def _text(cell):
    """Повторяем формат ссылок, индексов и переносов из engine/engine.js."""
    cell = cell.replace('</a><a class="ref"', '</a>,<a class="ref"')
    cell = re.sub(r'<a class="ref"[^>]*>(\d+)</a>', r'[\1]', cell)
    cell = re.sub(r'<sub>(.*?)</sub>', r'_{\1}', cell)
    cell = re.sub(r'<sup>(.*?)</sup>', r'^{\1}', cell)
    lines = re.split(r'<br\s*/?>', cell)
    return '\n\n'.join(' '.join(html.unescape(re.sub(r'<[^>]+>', '', s)).split()) for s in lines)


def _render(table):
    rows = [[(attrs, _text(cell)) for attrs, cell in CELL.findall(row)]
            for row in ROW.findall(table)]
    if len(rows) < 2 or len(rows[0]) < 2 or 'colspan' in table:
        return None
    source = '\n\n'.join(' | '.join(value for _, value in row) for row in rows)

    # У Markdown нет rowspan. Повторяем значение в каждой строке объединённой ячейки.
    for i, row in enumerate(rows):
        for j, (attrs, value) in enumerate(row):
            if 'rowspan' in attrs:
                span = re.search(r'\browspan="(\d{1,4})"', attrs)
                if not span or not 1 <= int(span[1]) <= len(rows) - i:
                    return None
                for child in rows[i + 1:i + int(span[1])]:
                    child.insert(j, ('', value))
    width = len(rows[0])
    if any(len(row) != width for row in rows):
        return None
    lines = []
    for row in rows:
        cells = [value.replace('|', r'\|').replace('\n\n', '<br>') for _, value in row]
        lines.append('| ' + ' | '.join(cells) + ' |')
    lines.insert(1, '| ' + ' | '.join(['---'] * width) + ' |')
    return source, '\n'.join(lines)


def format_tables(markup: str, markdown: str) -> str:
    """Заменяем только полное совпадение всех строк таблицы вне блоков кода."""
    plain = FENCE.sub(lambda m: '\0' * len(m[0]), markdown)
    padded = '\n\n' + plain + '\n\n'
    result, start = [], 0
    for table in TABLE.findall(markup):
        pair = _render(table)
        if not pair:
            continue
        source, replacement = pair
        offset = padded.find('\n\n' + source + '\n\n', start)
        if offset < 0:
            continue
        result.extend((markdown[start:offset], replacement))
        start = offset + len(source)
    result.append(markdown[start:])
    return ''.join(result)
