"""Воспроизвести оба отчёта главы 6 по файлам из архивов ученика."""
import csv
import io
import sqlite3
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1] / 'dist' / 'materials'


def read(lesson, name):
    archive, = ROOT.glob(f'team-6-{lesson}-*.zip')
    with ZipFile(archive) as bundle:
        return bundle.read(f'{archive.stem}/{name}').decode('utf-8-sig')


def rows(lesson, name):
    return list(csv.DictReader(io.StringIO(read(lesson, name))))


def check_river(db):
    first = [(r['hour_start'][:2], int(r['closed_visits']), int(r['total_minutes']))
             for r in rows(1, 'v1.csv')]
    versions = [[(r['hour'], int(r['visits']), int(r['minutes']))
                 for r in rows(2, f'hours-v{v}.csv')] for v in (1, 2)]
    assert first == versions[0]
    db.execute('CREATE TABLE visits (visit_id TEXT PRIMARY KEY, point_id, ticket_at, closed_at)')
    db.executemany('INSERT INTO visits VALUES (:visit_id,:point_id,:ticket_at,:closed_at)',
                   rows(3, 'river-v2.csv'))
    restored = [(r['id'], r['ticket_at'], r['closed_at']) for r in rows(2, 'restored.csv')]
    assert len(set(r[0] for r in restored)) == len(restored) == 10
    for vid, start, end in restored:
        entry = db.execute('SELECT ticket_at,closed_at FROM visits WHERE visit_id=?', (vid,)).fetchone()
        assert entry == (f'2026-03-04 {start}:00', f'2026-03-04 {end}:00'), vid
    query = read(3, 'hours-v2.sql')
    for index, expected in ((1, ('19', 11)), (0, ('18', 12))):
        result = db.execute(query).fetchall()
        assert [row[:3] for row in result] == versions[index]
        assert [(r[0], r[3]) for r in result if r[3] == max(x[3] for x in result)] == [expected]
        if index:
            db.executemany('DELETE FROM visits WHERE visit_id=?', [(r[0],) for r in restored])


def check_marketing(db):
    db.execute('CREATE TABLE events (visit_id,channel,event)')
    db.execute('CREATE TABLE payments (visit_id TEXT PRIMARY KEY,amount_rub INTEGER)')
    db.executemany('INSERT INTO events VALUES (:visit_id,:channel,:event)', rows(3, 'events.csv'))
    db.executemany('INSERT INTO payments VALUES (:visit_id,:amount_rub)', rows(3, 'payments.csv'))
    # Ошибка в черновике намеренная. Проверьте её и ответ по реестру независимо.
    assert dict(db.execute(read(3, 'marketing.sql'))) == {'Поиск': 3, 'Письма': 1}
    totals = db.execute("""
        SELECT channel, COUNT(*), COUNT(p.visit_id), SUM(amount_rub)
        FROM events LEFT JOIN payments AS p USING (visit_id)
        WHERE event='visit' GROUP BY channel
    """).fetchall()
    assert sorted(totals) == [('Письма', 3, 2, 500), ('Поиск', 3, 2, 500)]
    discrepancies = db.execute("""
        SELECT p.visit_id, COUNT(e.event)
        FROM payments p LEFT JOIN events e ON p.visit_id=e.visit_id AND e.event='paid'
        GROUP BY p.visit_id HAVING COUNT(e.event) <> 1
    """)
    assert dict(discrepancies) == {'А1': 2, 'Б2': 0}


if __name__ == '__main__':
    with sqlite3.connect(':memory:') as con:
        check_river(con)
        check_marketing(con)
    print('TEAM 6.1–6.3 OK. Обе версии отчёта, 10 восстановленных визитов и данные маркетинга совпадают.')
