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
from zipfile import BadZipFile, ZipFile
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'site'
ATTR = re.compile(r'\b(?:href|src)="([^"]+)"')
IDS = re.compile(r'\bid="([^"]+)"')


def cover_digest(path):
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n' or unpack('>II', data[16:24]) != (1200, 630):
        raise SystemExit(f'{path}: ожидается обложка PNG размером 1200 × 630')
    return hashlib.sha256(data).hexdigest()[:12]


def check_cover():
    original = SITE / 'share-preview.png'
    name = 'share-preview-' + cover_digest(original) + '.png'
    if (SITE / name).read_bytes() != original.read_bytes():
        raise SystemExit(f'Файл {name} не совпадает с обложкой')
    return name


def lesson_covers():
    course = json.loads((ROOT / 'engine/course.json').read_text(encoding='utf8'))
    files = {p['id']: p['file'] + '.html' for b in course['blocks'] for t in b['topics']
             for p in t['pages'] if p.get('file')}
    covers, seen = {}, set()
    for path in (SITE / 'share').glob('*.png'):
        pid, _, version = path.stem.rpartition('-')
        if pid not in files or version != cover_digest(path):
            raise SystemExit(f'{path}: неверный урок или версия обложки')
        if version in seen or files[pid] in covers:
            raise SystemExit(f'{path}: повтор обложки урока')
        seen.add(version)
        covers[files[pid]] = 'share/' + path.name
    missing = [pid for pid, filename in files.items() if filename not in covers]
    if missing:
        raise SystemExit('Нет индивидуальных обложек. Обновите их и пересоберите сайт: '
                         'node tools/render_lesson_cards.cjs ' + ' '.join(missing))
    return covers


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
    if meta.get('twitter:image:alt') != meta.get('og:image:alt'):
        bad.append(f'{page.name}: разные описания картинки для соцсетей')
    if meta.get('twitter:card') != 'summary_large_image' or (meta.get('og:image:width'), meta.get('og:image:height')) != ('1200', '630'):
        bad.append(f'{page.name}: неверный формат карточки')


def check_investigations(catalog, data):
    """Check the downloadable copy against the exact content sent to Warpbook."""
    errors = []
    books = data.get('books', {})
    if not books:
        return ['practice.html: нет исследований']
    for key in books:
        path = catalog.parent / 'investigations' / (key + '.json')
        try:
            book = json.loads(path.read_text('utf8'))
            if book['version'] != 1 or book['id'] != key:
                errors.append(f'{key}: проверьте версию и код блокнота')
            with ZipFile(path.with_suffix('.zip')) as archive:
                names = {source['name'] for source in book['files']}
                for source in book['files']:
                    if archive.read(source['name'] + '.csv') != source['csv'].encode('utf8'):
                        errors.append(f'{key}: таблица {source["name"]} в архиве отличается от исходной')
                for mode in ('work', 'review'):
                    doc = book[mode]
                    blocks = {b['id']: b for b in doc['blocks']}
                    if (doc != json.loads(archive.read(mode + '.json')) or doc['version'] != 1
                            or len(blocks) != len(doc['blocks'])
                            or any(step not in blocks for step, _ in book['steps'])
                            or any(not names.issuperset(block.get('datasetNames', [])) for block in blocks.values())
                            or any(' AS ' + v['param'] not in blocks[k]['sql'] for k, v in book['controls'].items())):
                        errors.append(f'{key}: проверьте данные, шаги и параметры {mode}')
        except (BadZipFile, OSError, KeyError, TypeError, ValueError) as error:
            errors.append(f'{key}: ошибка в материалах исследования ({error})')
    print(f'Исследований Warpbook: {len(books)}')
    return errors


def main():
    if not (SITE / 'index.html').exists():
        raise SystemExit(f'{SITE}: нет index.html — сначала python3 tools/build_site.py')
    ids = {p: set(IDS.findall(p.read_text(encoding='utf-8'))) for p in SITE.glob('*.html')}
    # practice.js открывает карточку по ключу задачи в уже собранном каталоге.
    catalog = SITE / 'practice.html'
    bad = []
    if catalog in ids:
        data = re.search(r'window\.A101 = (\{.*?\});</script>', catalog.read_text('utf-8'))
        if data:
            payload = json.loads(data[1])
            ids[catalog].update(payload.get('tasks', {}))
            bad.extend(check_investigations(catalog, payload))
    cover = check_cover()
    cards = lesson_covers()
    print(f'Индивидуальных обложек уроков: {len(cards)}')
    badges = {f'badge-{f.stem}.html': f for f in (SITE / 'design/badge-cards').glob('*.png')}
    if not badges or badges.keys() != {p.name for p in ids if p.name.startswith('badge-')}:
        raise SystemExit('Наборы наград и их обложек не совпадают')
    if len({cover_digest(p) for p in badges.values()}) != len(badges):
        raise SystemExit('Повтор обложки награды')
    cards.update({page: f'design/badge-cards/{f.name}' for page, f in badges.items()})
    if (SITE / 'course-sync.js').is_file():
        profile = (SITE / 'profile.html').read_text('utf8')
        if 'course-sync.js' in profile or 'stats.js' in profile or 'noindex' not in profile:
            raise SystemExit('Публичная коллекция должна открываться отдельно от кабинета и статистики')
        cards['profile.html'] = 'design/collection-preview.png'
        cover_digest(SITE / cards['profile.html'])
    print(f'Индивидуальных обложек наград: {len(badges)}')
    links, mats = 0, set()
    for page, own in sorted(ids.items()):
        text = page.read_text(encoding='utf-8')
        check_share(page, text, cards.get(page.name, cover), bad)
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
