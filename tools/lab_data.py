"""Данные занятий Warpbook. Для сборки достаточно стандартной библиотеки Python."""
import csv
import io
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'engine' / 'labs'
SHOP = ROOT / 'data' / 'shop' / 'shop.sqlite'
BI = ROOT / 'dist' / 'materials' / 'bi-6-2-one-row-one-grain'
CHECKS = {
    'orders': '"order" INTEGER, total INTEGER',
    'items': '"order" INTEGER, line INTEGER, sku TEXT, qty INTEGER, price INTEGER',
    'payments': 'payment TEXT, "order" INTEGER, amount INTEGER',
}


def database(pack):
    db = sqlite3.connect(':memory:')
    if pack == 'shop':
        source = sqlite3.connect(SHOP.as_uri() + '?mode=ro', uri=True)
        source.backup(db)
        source.close()
    elif pack == 'checks':
        for name, fields in CHECKS.items():
            db.execute(f'CREATE TABLE {name} ({fields})')
            with (BI / (name + '.csv')).open(encoding='utf-8-sig', newline='') as f:
                rows = csv.reader(f)
                keys = next(rows)
                db.executemany(f'INSERT INTO {name} VALUES ({",".join("?" for _ in keys)})', rows)
    else:
        raise ValueError(pack)
    return db


def tables(db):
    result = {}
    for name, in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"):
        fields = db.execute(f'PRAGMA table_info({name})').fetchall()
        buf = io.StringIO(newline='')
        out = csv.writer(buf, lineterminator='\n')
        out.writerow(row[1] for row in fields)
        for row in db.execute(f'SELECT * FROM {name}'):
            if '__A101_NULL__' in row:
                raise ValueError(f'В таблице {name} встретился код пропуска')
            out.writerow('__A101_NULL__' if v is None else v for v in row)
        result[name] = dict(csv=buf.getvalue(), types=[row[2] for row in fields])
    return result


def workbook(tasks):
    """JSON для Warpbook. Эталонные строки вычисляются на исходных данных при сборке."""
    packs = {}
    for key in ('shop', 'checks'):
        db = database(key)
        packs[key] = tables(db)
        for task in tasks:
            if task['pack'] != key:
                continue
            result = db.execute(task['solution'])
            task['expected'] = result.fetchall()
            if not 0 < len(task['expected']) <= 50:
                raise ValueError(task['id'])
        db.close()
    return {'version': 1, 'packs': packs, 'tasks': tasks}
