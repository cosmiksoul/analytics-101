"""Проверка всех 47 уроков BI после сборки сайта.

Из корня запустите python tools/test_bi.py. Нужна только стандартная библиотека.
Тесты в браузере используют Node.js и Playwright с установленным Chromium.
node tools/test_bi_pilot.cjs
node tools/test_bi_course.cjs
node tools/test_bi_project.cjs
"""
from concurrent.futures import ThreadPoolExecutor
from html import unescape
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
COURSE = json.loads((ROOT / 'engine/course.json').read_text('utf8'))
BLOCK = next(b for b in COURSE['blocks'] if b['key'] == 'bi')
LESSONS = [p for t in BLOCK['topics'] for p in t['pages']]


def check(i):
    lesson = LESSONS[i]
    pid, stem = lesson['id'], lesson['file']
    folder = ROOT / 'pages' / pid
    script = (folder / 'page.js').read_text('utf8')
    data = re.search(r'const (?:content|page)\s*=\s*(\{.*)', script)
    page = json.JSONDecoder().raw_decode(data[1])[0]
    article = (folder / 'article.html').read_text('utf8')
    answer = re.search(r'<details class="bi-explain".*?<pre><code>(.*?)</code>', article, re.S)
    code = page['code']['demo']
    expected = {'example.py': str(code['out']).strip(), 'solution.py': unescape(answer[1]).strip()}
    html = (SITE / (stem + '.html')).read_text('utf8')
    meta = json.JSONDecoder().raw_decode(html.split('window.A101 = ')[1])[0]
    assert len(html.encode()) < 250 * 1024, pid
    assert page['id'] == meta['page']['id'] == pid
    for direction, j in [('prev', i - 1), ('next', i + 1)]:
        other = meta[direction]
        if 0 <= j < len(LESSONS):
            assert other['id'] == LESSONS[j]['id'], (pid, direction)
        else:
            assert not other, (pid, direction)
    archive = SITE / meta['materials']['zip']
    assert archive.stat().st_size == meta['materials']['zipBytes'], pid
    with ZipFile(archive) as z, tempfile.TemporaryDirectory(prefix='bi-') as name:
        assert z.testzip() is None, pid
        files = {f.filename for f in z.infolist() if not f.is_dir()}
        assert {f'{stem}/{p.name}' for p in (SITE / 'materials' / stem).iterdir()} == files, pid
        for item in files:
            assert z.read(item) == (SITE / 'materials' / item).read_bytes(), item
        dest = Path(name)
        for item in files:
            (dest / Path(item).name).write_bytes(z.read(item))
        for filename in ['practice.md', 'README.md', stem + '.md']:
            assert (dest / filename).stat().st_size > 60, (pid, filename)
        assert (dest / 'example.py').read_text('utf8').strip() == code['code'].strip(), pid
        for filename, result in expected.items():
            proc = subprocess.run([sys.executable, filename], cwd=dest,
                                  env={**os.environ, 'PYTHONUTF8': '1'},
                                  capture_output=True, encoding='utf8', timeout=30)
            assert proc.returncode == 0, (pid, filename, proc.stderr)
            assert proc.stdout.strip() == result, (pid, filename, proc.stdout, result)
        if pid.startswith('bi-12-'):
            for path in ['partial.csv', 'fixed.csv']:
                assert (dest / path).exists() == (pid == 'bi-12-3')
    return pid


if __name__ == '__main__':
    assert len(BLOCK['topics']) == 12 and len(LESSONS) == 47
    with ThreadPoolExecutor(max_workers=3) as pool:
        passed = list(pool.map(check, range(len(LESSONS))))
    print(f'Проверено {len(passed)} страниц с архивами и {2 * len(passed)} запусков программ.')
