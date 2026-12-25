"""Проверка итогового проекта после сборки сайта. Запуск из корня проекта."""
import csv
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MAT = ROOT / 'site' / 'materials'
INDEX = json.loads((ROOT / 'dist' / 'materials' / 'index.json').read_text('utf8'))['pages']


def run(folder, script):
    return subprocess.run([sys.executable, '-X', 'utf8', script], cwd=folder, capture_output=True,
                          text=True, encoding='utf8', check=True, timeout=15).stdout.strip()


def rows(file):
    with file.open(encoding='utf8') as stream:
        return list(csv.DictReader(stream))


with tempfile.TemporaryDirectory() as work:
    dirs = []
    for n in (1, 2, 3):
        data = INDEX[f'da-12-{n}']
        archive = ROOT / 'site' / data['zip']
        assert archive.stat().st_size == data['zipBytes']
        with zipfile.ZipFile(archive) as bundle:
            assert bundle.testzip() is None
            assert set(bundle.namelist()) == {data['file'] + '/' + item['name'] for item in data['files']}
            for item in data['files']:
                name = data['file'] + '/' + item['name']
                assert (Path(work) / name).resolve().is_relative_to(Path(work).resolve())
                assert bundle.read(name) == (MAT / name).read_bytes()
            bundle.extractall(work)
        folder = Path(work) / data['file']
        dirs.append(folder)
        assert len((folder / (data['file'] + '.md')).read_text('utf8')) > 9000
    a, b, c = dirs
    assert run(a, 'example.py').splitlines() == ['1 160 280000', '2 170 220000']
    run(a, 'solution.py')
    for filename in ['orders.csv', 'visitors.csv']:
        assert (a / filename).read_bytes() == (b / filename).read_bytes()
    events = rows(a / 'events.csv')
    second = [r for r in events if int(r['user_id']) >= 2001 and r['status'] == 'paid']
    assert len(second) == 172 and sum(int(r['amount']) for r in second) == 223000
    with (a / 'events.csv').open('a', encoding='utf8') as stream:
        stream.write('5330,2320,900,1,paid\n')
    try:
        run(a, 'solution.py')
    except subprocess.CalledProcessError as e:
        assert 'Расхождение версий' in e.stderr
    else:
        raise AssertionError('Противоречивые версии приняты')
    assert run(b, 'example.py').splitlines() == [
        '1 new 400 40000 100.0', '1 returning 600 240000 400.0',
        '2 new 800 120000 150.0', '2 returning 200 100000 500.0']
    assert run(b, 'solution.py').splitlines() == ['280000 160000 220000 Шаги -120000 60000',
                                                '280000 360000 220000 Шаги 80000 -140000']
    assert len(rows(c / 'pilot.csv')) == 4000
    assert 'Границы -3.73 и 4.73 ₽' in run(c, 'example.py')
    assert run(c, 'solution.py').splitlines() == [
        '50 5.00 [0.46, 9.54]', '80 0.50 [-3.73, 4.73]', '200 -17.50 [-20.88, -14.12]']
    print('DA 12 · архивы, решения, передача данных между этапами и проверка конфликтов OK')
