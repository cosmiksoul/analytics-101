"""Сквозные проверки сервиса и проекта ML на собранных материалах.
Запуск из корня: python tools/test_ml_project.py (нужен scikit-learn).
"""
import json
import os
from pathlib import Path
import sys
import tempfile
from threading import Thread
from urllib.request import build_opener, ProxyHandler
from urllib.error import HTTPError
from wsgiref.simple_server import make_server
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
MAT = ROOT / 'site' / 'materials'


def open_lesson(pid, target):
    path = next(MAT.glob('ml-' + pid + '-*.zip'))
    with ZipFile(path) as z:
        assert not z.testzip()
        z.extractall(target)
    return target / path.stem


def check_service(folder):
    sys.path.insert(0, str(folder))
    try:
        from service import app, choose
        data = json.loads((folder / 'orders.json').read_text('utf8'))
        assert [choose(row)['minutes'] for row in data] == [35, 38, 38, 29]
        with make_server('127.0.0.1', 0, app) as httpd:
            thread = Thread(target=httpd.serve_forever, daemon=True)
            thread.start()
            try:
                url = 'http://127.0.0.1:%d/' % httpd.server_port
                opener = build_opener(ProxyHandler({}))
                for row in data:
                    with opener.open(url, data=json.dumps(row).encode(), timeout=5) as req:
                        assert json.load(req) == choose(row)
                for payload in [b'{}', b'not-json', b'[]']:
                    try:
                        opener.open(url, data=payload, timeout=5)
                    except HTTPError as exc:
                        assert exc.code == 400
                        exc.close()
                    else:
                        raise AssertionError('Ожидался отказ для неверного ввода')
            finally:
                httpd.shutdown()
                thread.join()
    finally:
        sys.path.pop(0)
    print('14.2 · четыре запроса и три проверки обработки ошибок прошли')


def check_project(tmp):
    start, defense, final = [open_lesson(pid, tmp) for pid in ('15-1', '15-2', '15-3')]
    assert not list(start.glob('exam*.csv'))
    assert not list(defense.glob('rollout*'))
    for f in ('dev.csv','dev_labels.csv','sample.py','brief.md'):
        assert (start/f).read_bytes() == (defense/f).read_bytes(), f
    for f in ('sample.py','brief.md'):
        assert (start/f).read_bytes() == (final/f).read_bytes(), f
    previous = Path.cwd()
    sys.path.insert(0, str(defense))
    try:
        os.chdir(defense)
        from sample import split, read, inputs, attach, rule, quality, zones
        from models import compare, portable
        train, valid = split()
        assert len(train) == 166 and len(valid) == 72
        assert {r['id'] for r in inputs('dev')} - {r['id'] for r in train + valid} == {'1161','1166'}
        models, spec = compare(train)
        assert spec == json.loads((final/'line-01.json').read_text('utf8'))
        control = attach(inputs('exam'), 'exam', '2026-03-14T10:00')
        assert len(control) == 72
        assert [quality(valid, fn) for fn in models.values()] == [(72,6.92,5),(72,3.01,1),(72,3.9,1)]
        assert [quality(control, fn) for fn in models.values()] == [(72,6.25,3),(72,3.22,3),(72,3.81,3)]
        assert all(models['line'](r)==portable(spec)(r) for r in valid+control)
        for actual, saved in zip(valid, read('validation'), strict=True):
            assert actual['id'] == saved['id']
            for name, fn in models.items():
                assert fn(actual) == int(saved[name])
                assert int(saved['delta_'+name]) == actual['actual']-fn(actual)
        assert [sorted(int(r[k]) for r in read('timing'))[18] for k in models] == [2,12,8]
        assert not {r['id'] for r in inputs('dev')} & {r['id'] for r in control}
        prior = {r['id'] for r in inputs('dev')+control}
        sys.path[0] = str(final)
        os.chdir(final)
        from show import display, load, replay, audit, write_log
        events = inputs('rollout')
        assert not prior & {r['id'] for r in events}
        assert len(events)+len(prior)==384
        assert all(display(r, spec)['minutes']==models['line'](r)
                   for r in events if r['zone'] in spec['zones'])
        order=events[1]
        assert [display(order,m,t)['minutes'] for m,t in
                [(spec,130),(spec,70),(None,70),(load(),70)]]==[29,44,38,44]
        rows = replay(spec,6)
        write_log(rows)
        assert len(read('shown')) == 72
        assert audit(rows, '2026-03-17T00:00')==(70,72,7.67,11)
        assert audit(rows)==(72,72,7.53,11)
        for model, outage, counts in [
                (spec,6, [(3.96,1),(15.29,10),(3.33,0)]),
                (spec,0, [(3.46,1),(15.88,11),(2.54,0)]),
                (None,6, [(6.46,0),(15.29,10),(7.92,2)])]:
            got=[audit(group)[2:] for _,group in zones(replay(model,outage))]
            assert got==counts,got
    finally:
        os.chdir(previous)
        sys.path.pop(0)
    print('15.1–15.3 · сверены 384 поездки, версия модели, контроль, сроки, три журнала и возврат')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as name:
        tmp=Path(name)
        check_service(open_lesson('14-2',tmp))
        check_project(tmp)
