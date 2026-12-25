"""Проверка трёх самостоятельных работ DA по исходным файлам курса. Нужна только стандартная библиотека."""
from collections import Counter, defaultdict
import csv
from datetime import date, datetime, timedelta
import gzip
import json
from pathlib import Path
import zipfile


ROOT = Path(__file__).resolve().parents[1]
MAT = ROOT / 'dist' / 'materials'
INDEX = json.loads((MAT / 'index.json').read_text('utf-8'))['pages']


def exercise(pid, data):
    item = INDEX[pid]
    folder = MAT / item['file']
    archive = MAT / (item['file'] + '.zip')
    assert archive.stat().st_size == item['zipBytes']
    with zipfile.ZipFile(archive) as z:
        for name in ('practice.md', data):
            src = ROOT / 'pages' / pid / 'materials' / name
            expected = src.read_text('utf-8').encode()
            assert (folder / name).read_text('utf-8').encode() == expected
            assert z.read(item['file'] + '/' + name) == expected
            assert next(f['bytes'] for f in item['files'] if f['name'] == name) == len(expected)
    brief = (folder / 'practice.md').read_text('utf-8')
    assert brief.count('\n## Разбор\n') == 1 and data in brief
    return folder


def rows(filename):
    with filename.open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def reconcile():
    folder = exercise('da-2-4', 'managers_march.csv')
    orders = rows(folder / 'data/orders.csv')
    managers = rows(folder / 'managers_march.csv')
    matches = Counter((r['country'], r['channel']) for r in managers)
    paid = [r for r in orders if r['status'] == 'paid']
    assert len(orders) == 32 and len(paid) == len({r['order_id'] for r in paid}) == 25
    countries = Counter()
    joined = []
    for order in paid:
        countries[order['country']] += int(order['amount'])
        joined.extend([order] * max(1, matches[order['country'], order['channel']]))
    assert countries == {'BY': 22270, 'KZ': 13180, 'RU': 27640, 'UZ': 16340}
    assert sum(countries.values()) == 79430 and sum(int(r['amount']) for r in joined) == 89270
    assert Counter(r['order_id'] for r in joined) - Counter(r['order_id'] for r in paid) == {'1012': 1, '1030': 1}


def receipts():
    folder = exercise('da-8-4', 'receipts.csv')
    checks = rows(folder / 'receipts.csv')
    cash, screen = {}, {}
    for row in checks:
        k = row['receipt_id']
        cash[k] = int(row['payment_1']) + int(row['payment_2'])
        screen[k] = int(row['reported'])
        assert screen[k] == cash[k] * int(row['lines'])
    assert cash == {'701': 1200, '702': 800, '703': 600} and sum(screen.values()) == 5000
    assert 400 + 400 == cash['702'] and screen['701'] - cash['701'] == 2400


def weekly_sales():
    folder = exercise('da-9-4', 'weekly_sales.csv')
    # Те же правила очистки и объединения устройств, что и в decompose.py.
    with gzip.open(MAT / 'data/events/events.csv.gz', 'rt', encoding='utf-8-sig') as f:
        log = {}
        for row in csv.DictReader(f):
            log.setdefault(row['event_id'], row)
    counts = Counter()
    for r in log.values():
        day = (datetime.fromisoformat(r['event_time'].replace('Z', '+00:00')) + timedelta(hours=3)).date()
        r['day'] = day
        if r['origin'] == 'client':
            counts[r['anonymous_id'], day] += 1
    bots = {device for (device, _), n in counts.items() if n > 100}
    users = {}
    events = []
    first = date(2026, 5, 25)
    for r in log.values():
        if r['anonymous_id'] in bots or not date(2026, 1, 5) <= r['day'] <= date(2026, 6, 28):
            continue
        if r['anonymous_id'] and r['user_id']:
            users.setdefault(r['anonymous_id'], r['user_id'])
        if 0 <= (r['day'] - first).days < 21:
            events.append(r)
    groups = defaultdict(list)
    for r in events:
        start = (r['day'] - timedelta(days=r['day'].weekday())).isoformat()
        r['person'] = r['user_id'] or users.get(r['anonymous_id'], r['anonymous_id'])
        for platform in ('all', r['platform']):
            groups[start, platform].append(r)
    for item in rows(folder / 'weekly_sales.csv'):
        batch = groups.pop((item['week_start'], item['platform']))
        paid = [r for r in batch if r['event_name'] == 'order_paid']
        assert len(paid) == len({r['order_id'] for r in paid})
        values = (len({r['person'] for r in batch}), len({r['person'] for r in paid}), len(paid),
                  sum(int(float(r['revenue'])) for r in paid), sum(r['event_name'] == 'payment_failed' for r in batch))
        assert values == tuple(int(item[k]) for k in ('active', 'buyers', 'orders', 'revenue', 'failed')), item
    assert not groups


if __name__ == '__main__':
    reconcile()
    receipts()
    weekly_sales()
    print('Проверены файлы и расчёты трёх самостоятельных работ DA, включая 12 строк отчёта по событиям.')
