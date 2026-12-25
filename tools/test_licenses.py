"""Проверка ссылок, авторства и лицензий в опубликованной сборке. Запуск после tools/build_site.py."""
from io import BytesIO
import json
from pathlib import Path
import re
from zipfile import ZipFile

from material_license import notice

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
AUTHOR = 'Kanstantsin Hupalau'
COURSE = 'https://cosmiksoul.github.io/analytics-101/'


def check_pages(index):
    for name in ('LICENSES/MIT.txt', 'LICENSES/CC-BY-NC-SA-4.0.txt', 'LICENSE.txt'):
        source = ROOT / ('LICENSE' if name == 'LICENSE.txt' else name)
        assert (SITE / name).read_bytes() == source.read_bytes(), name
    page = (SITE / 'license.html').read_text('utf8')
    assert 'src="course-sync.js"' not in page
    for text in (AUTHOR, 'mailto:cosmiksoul@gmail.com', 'linkedin.com/in/konstantin-gupalov/',
                 'creativecommons.org/licenses/by-nc-sa/4.0/legalcode.ru', 'LICENSES/MIT.txt'):
        assert text in page, text
    data = json.loads(re.search(r'window\.A101 = (.+?);</script>', page).group(1))
    assert data['url'] == COURSE
    assert {pid: lesson[1] for pid, lesson in data['lessons'].items()} == {
        pid: entry['file'] for pid, entry in index['pages'].items()
    }
    lessons = {item['file']: pid for pid, item in index['pages'].items()}
    pages = list(SITE.glob('*.html'))
    for path in pages:
        if path.name in ('404.html', 'license.html'):
            continue
        pid = lessons.get(path.stem)
        text = path.read_text('utf8')
        target = 'license.html' + ('?lesson=' + pid if pid else '')
        assert text.count(f'rel="license" href="{target}"') == 1 and AUTHOR in text, path
        if pid:
            assert f'"source":"{COURSE}{path.name}"' in text, path
    assert set(lessons) <= {path.stem for path in pages}
    print(f'Проверено страниц {len(pages)}, из них уроков {len(lessons)}')


def check_downloads(index):
    expected = notice()
    assert AUTHOR.encode() in expected and b'Permission is hereby granted' in expected
    projects = 0
    for group, items in index.items():
        for key, item in items.items():
            archive = SITE / item['zip']
            folder = item['file'] if group == 'pages' else 'data/' + key
            name = folder + '/LICENSE.txt'
            assert archive.stat().st_size == item['zipBytes'], archive
            assert (SITE / 'materials' / name).read_bytes() == expected, name
            assert [f['bytes'] for f in item['files'] if f['path'] == 'materials/' + name] == [len(expected)], name
            with ZipFile(archive) as outer:
                assert outer.namelist().count(name) == 1 and outer.read(name) == expected, archive
                if folder + '/project.zip' in outer.namelist():
                    with ZipFile(BytesIO(outer.read(folder + '/project.zip'))) as inner:
                        assert inner.read('shop-project/LICENSE.txt') == expected, key
                        projects += 1
    print(f'Архивы уроков {len(index["pages"])}, наборов данных {len(index["data"])}, вложенных проектов {projects}')


if __name__ == '__main__':
    manifest = json.loads((ROOT / 'dist/materials/index.json').read_text('utf8'))
    check_pages(manifest)
    check_downloads(manifest)
