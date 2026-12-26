"""Врезки и внутренние ссылки для читателей, которые открывают уроки в разном порядке."""
import json
import re
from html import escape
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / 'engine' / 'contexts'


def _unique(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError(f'Повтор ключа в контексте урока: {key}')
        result[key] = value
    return result


def read_contexts(course):
    pages = {p['id']: p for block in course['blocks'] for topic in block['topics']
             for p in topic['pages'] if p.get('file')}
    contexts = {}
    for source in sorted(SOURCE.glob('*.json')):
        groups = json.loads(source.read_text(encoding='utf-8'), object_pairs_hook=_unique)
        for group in groups:
            background = group['background'].strip()
            series = group['lessons']
            for pid, row in series.items():
                if pid not in pages or pid in contexts or not pid.startswith(source.stem + '-'):
                    raise ValueError(f'{source.name}: неизвестный или повторный урок {pid}')
                detail = row.strip()
                if not background or not detail:
                    raise ValueError(f'{pid}: нет условия задачи')
                contexts[pid] = (background, detail, tuple(series))
    return pages, contexts


# В тексте встречаются «уроке DA 3.1», «уроках 3.1–3.4», «уроках 7.1 и 7.2».
# Пропускаем HTML, готовые ссылки и код, не меняем сами номера и пробелы.
_SPACE = r'(?:\s|&nbsp;)+'
_REFERENCES = re.compile(
    r'<(?P<tag>a|code|pre|script|style|textarea)\b[^>]*>.*?</(?P=tag)>|<!--.*?-->|<[^>]+>|'
    rf'\b(?:урок(?:а|е|и|у|ам|ах|ов|ом)?|страниц(?:а|е|ы|ей|у)){_SPACE}'
    rf'(?:(?P<module>DA|BI|DE|ML|AI|TEAM){_SPACE})?(?P<num>\d+\.\d+)\b'
    rf'(?:(?:[–—]|{_SPACE}и{_SPACE})(?P<other>\d+\.\d+)\b)?',
    re.I | re.S,
)


def _href(page):
    return escape(page['file']) + '.html?from=context'


def render(article, pid, pages, contexts):
    def link(match):
        if not match['num']:
            return match[0]
        module = (match['module'] or pid.split('-')[0]).lower()

        def anchor(num, label):
            target = module + '-' + num.replace('.', '-')
            if target == pid or target not in pages:
                return label
            page = pages[target]
            return (f'<a class="lesson-ref" href="{_href(page)}" '
                    f'title="{escape(page["title"])}">{label}</a>')

        first, last = match['num'], match['other']
        if not last:
            return anchor(first, match[0])
        split = match.end('num') - match.start()
        return anchor(first, match[0][:split]) + match[0][split:-len(last)] + anchor(last, last)

    # В библиографии все адреса попадают в экспорт. Там оставляем только авторские источники.
    body, separator, sources = article.partition('<section class="sources"')
    article = _REFERENCES.sub(link, body) + separator + sources
    if pid not in contexts:
        return article
    background, detail, series = contexts[pid]
    inset = (
        f'<details class="lesson-context" id="context" data-series="{" ".join(series)}" open>\n'
        '<summary><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" '
        'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
        '<path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4'
        'm-6 0H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="3.2"/></svg>Контекст задачи</summary>\n'
        f'<div><p>{escape(background)}</p><p>{escape(detail)}</p></div>\n</details>\n'
    )
    marker = '<section data-sec="idea"'
    if article.count(marker) != 1:
        raise ValueError(f'{pid}: не найдено начало урока')
    return article.replace(marker, inset + marker, 1)
