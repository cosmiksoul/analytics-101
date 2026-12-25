"""Проверка AI после сборки. Запускайте из корня командой python tools/test_ai_materials.py."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
MATERIAL = DIST / 'materials'
env = dict(os.environ, PYTHONUTF8='1', PYTHONIOENCODING='utf8', PYTHONDONTWRITEBYTECODE='1')


def run(folder, *args, stdin=''):
    r = subprocess.run([sys.executable, *args], cwd=folder, encoding='utf8', text=True,
                       capture_output=True, timeout=60, input=stdin, env=env)
    if r.returncode:
        raise RuntimeError(f'{folder.name} {args} {r.stderr}')
    return r.stdout.strip()


def check_project(pid, folder):
    dev = run(folder, 'evaluate.py', 'dev')
    d = json.loads((folder/'dev-results.json').read_text('utf8'))
    assert d['base']['correct'] == 9 and d['model']['correct'] == 12, dev
    assert d['model']['release'] and not d['base']['release']
    assert d['wins'] == ['D2', 'D4', 'D6'] and not d['losses']
    for version in ('base', 'model'):
        items = d['records'][version]
        assert [r['actual'][-1] for r in items] == [0]*9+[1, 0, 0]
        assert items[7]['actual'][0] == 'denied' and len(items[7]['path']) == 3
    console = run(folder, 'service.py', stdin='Сколько минут показали при покупке?\nСколько ехала посылка?\n\n')
    assert '71-shown' in console and '71-actual' in console
    if pid == 'ai-16-2':
        assert not (folder/'control-results.json').exists()
        run(folder, 'evaluate.py', 'control')
        report = json.loads((folder/'control-results.json').read_text('utf8'))
        assert report['base']['correct'] == 10 and report['model']['correct'] == 14
        assert report['losses'] == ['C13'] and len(report['wins']) == 5
        assert report['model']['critical'] == 1 and not report['model']['release']
        assert report['model']['total'] == 31 and report['model']['peak'] == 400
        assert report['records']['model'][12]['actual'] == ['rule', 3, 'P2', 0]
    else:
        assert not (folder/'control.json').exists()
    if pid == 'ai-16-3':
        out = run(folder, 'shift.py')
        assert 'записей 1' in out and '91-actual' in out and 'P3' in out, out


def check(pair):
    pid, entry = pair
    stem = entry['file']
    zfile = DIST/entry['zip']
    assert zfile.stat().st_size == entry['zipBytes']
    assert (ROOT/'site'/entry['zip']).read_bytes() == zfile.read_bytes()
    with tempfile.TemporaryDirectory() as d:
        folder = Path(d)/stem
        with zipfile.ZipFile(zfile) as archive:
            assert archive.testzip() is None
            expected = {stem+'/'+f['name'] for f in entry['files']}
            assert expected == set(archive.namelist()), pid
            for name in expected:
                assert (Path(d)/name).resolve().is_relative_to(folder)
                assert archive.read(name) == (MATERIAL/name).read_bytes()
            archive.extractall(d)
        for f in entry['files']:
            assert (DIST/f['path']).stat().st_size == f['bytes']
        md = (folder/(stem+'.md')).read_text('utf8')
        for s in ('## Анимация по шагам', '## Глоссарий', '## Источники', '## Вопросы для самопроверки', 'Самостоятельная работа'):
            assert s in md, (pid, s)
        if pid.startswith('ai-16-'):
            check_project(pid, folder)
        example = run(folder, 'example.py')
        assert example in md, (pid, example[:80])
        solution = run(folder, 'solution.py')
        markup = (ROOT/'pages'/pid/'article.html').read_text('utf8')
        assert solution == html.unescape(re.search(r'<pre><code>(.*?)</code></pre>', markup, re.S)[1]), pid
    return len(entry['files'])


if __name__ == '__main__':
    data = json.loads((MATERIAL/'index.json').read_text('utf8'))['pages']
    pages = [(k, v) for k, v in data.items() if k.startswith('ai-')]
    assert len(pages) == 64
    with ThreadPoolExecutor(3) as pool:
        files = sum(pool.map(check, pages))
    print(f'AI: {len(pages)} архивов, {files} файлов, 128 запусков примеров и решений, защита и восстановление OK')
