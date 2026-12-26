"""Проверка собранного сайта site/: внутренние ссылки, якоря, ссылки на материалы.

python3 tools/check_site.py [папка сайта]       по умолчанию site/

Проверяет href и src во всех .html (внешние http(s) и mailto пропускает), якоря #id на той же странице,
якоря оглавления course.html#da и #da-03 (их обрабатывает site.js: секции m-da, темы t-da-03)
и динамические ссылки на задания practice.html#da-2-4, пути материалов из window.A101. Код выхода 1, если что-то не нашлось.
"""
import hashlib
import json
import re
import sys
from pathlib import Path
from struct import unpack
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'site'
ATTR = re.compile(r'\b(?:href|src)="([^"]+)"')
IDS = re.compile(r'\bid="([^"]+)"')


def check_cover():
    """Адрес меняется вместе с PNG. Прежняя ссылка должна отдавать ту же обложку."""
    data = (SITE / 'share-preview.png').read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n' or unpack('>II', data[16:24]) != (1200, 630):
        raise SystemExit('Ожидается обложка PNG размером 1200 × 630')
    name = 'share-preview-' + hashlib.sha256(data).hexdigest()[:12] + '.png'
    if (SITE / name).read_bytes() != data:
        raise SystemExit(f'Файл {name} не совпадает с обложкой')
    return name


def check_share(page, text, cover, bad):
    if page.name in ('404.html', 'personal.html'):
        return
    head = text.partition('</head>')[0]
    meta = dict(re.findall(r'<meta (?:name|property)="([^"]+)" content="([^"]*)"', head))
    url = meta.get('og:url', '')
    suffix = '' if page.name == 'index.html' else page.name
    if not url.startswith('https://') or not url.endswith('/' + suffix) or f'rel="canonical" href="{url}"' not in head:
        bad.append(f'{page.name}: неверный адрес в og:url или canonical')
    image = url.rsplit('/', 1)[0] + '/' + cover
    for key in ('og:image', 'og:image:secure_url', 'twitter:image'):
        if meta.get(key) != image:
            bad.append(f'{page.name}: неверная ссылка {key}')
    for key in ('title', 'description', 'image:alt'):
        if not meta.get('og:' + key) or not meta.get('twitter:' + key):
            bad.append(f'{page.name}: нет {key} для соцсетей')
    if meta.get('twitter:card') != 'summary_large_image' or (meta.get('og:image:width'), meta.get('og:image:height')) != ('1200', '630'):
        bad.append(f'{page.name}: неверный формат карточки')


def main():
    if not (SITE / 'index.html').exists():
        raise SystemExit(f'{SITE}: нет index.html — сначала python3 tools/build_site.py')
    ids = {p: set(IDS.findall(p.read_text(encoding='utf-8'))) for p in SITE.glob('*.html')}
    # practice.js открывает карточку по ключу задачи в уже собранном каталоге.
    catalog = SITE / 'practice.html'
    if catalog in ids:
        data = re.search(r'window\.A101 = (\{.*?\});</script>', catalog.read_text('utf-8'))
        if data:
            ids[catalog].update(json.loads(data[1]).get('tasks', {}))
    cover = check_cover()
    bad, links, mats = [], 0, set()
    for page, own in sorted(ids.items()):
        text = page.read_text(encoding='utf-8')
        check_share(page, text, cover, bad)
        markup = re.sub(r'<script\b.*?</script>', '', text, flags=re.S)   # шаблоны ссылок в JS не проверяем
        for url in ATTR.findall(markup):
            if re.match(r'(?:https?:|mailto:|data:)', url) or url.startswith('//'):
                continue
            links += 1
            u = urlsplit(url)
            target = page if not u.path else (page.parent / unquote(u.path)).resolve()
            if not target.exists():
                bad.append(f'{page.name}: нет файла {url}')
                continue
            frag = unquote(u.fragment)
            if not frag or target.suffix != '.html':
                continue
            have = ids.get(target, set())
            if target.name == 'course.html':
                ok = f'm-{frag}' in have or f't-{frag}' in have
            else:
                ok = frag in have or frag == 'top'
            if not ok:
                bad.append(f'{page.name}: нет якоря {url}')
        m = re.search(r'window\.A101 = (\{.*?\});</script>', text)
        mat = json.loads(m.group(1)).get('materials') if m else None
        if mat:
            paths = [mat['zip']] + [f['path'] for f in mat['files'].values()] + [s['zip'] for s in mat['sets'].values()]
            for p in paths:
                if p not in mats and not (SITE / p).exists():
                    bad.append(f'{page.name}: нет материала {p}')
                mats.add(p)
    print(f'{SITE.name}/: страниц {len(ids)}, ссылок {links}, путей материалов {len(mats)}, ошибок {len(bad)}')
    for b in bad[:40]:
        print('  ✗', b)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
