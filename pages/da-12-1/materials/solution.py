"""Постройте orders.csv из журнала и проверьте его перед передачей."""
import csv
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('CREATE TABLE visitors(user_id INTEGER PRIMARY KEY, week INTEGER, segment TEXT)')
db.execute('CREATE TABLE events(order_id INTEGER, user_id INTEGER, amount INTEGER, version INTEGER, status TEXT)')
for table in ['visitors', 'events']:
    with open(table + '.csv', encoding='utf-8') as f:
        rows = csv.reader(f)
        placeholders = ','.join('?' for _ in next(rows))
        db.executemany(f'INSERT INTO {table} VALUES ({placeholders})', rows)

# Любое расхождение требует проверки у поставщика. Строки не пропускаем молча.
checks = {
    'Нет посетителя': 'SELECT user_id FROM events EXCEPT SELECT user_id FROM visitors',
    'Сменился владелец': 'SELECT order_id FROM events GROUP BY 1 HAVING COUNT(DISTINCT user_id)>1',
    'Расхождение версий': '''SELECT order_id, version FROM (SELECT DISTINCT * FROM events)
                             GROUP BY 1, 2 HAVING COUNT(*)>1''',
    'Неизвестный статус': "SELECT status FROM events WHERE status NOT IN ('paid','refunded','cancelled')",
}
for error, query in checks.items():
    record = db.execute(query).fetchone()
    if record:
        raise ValueError((error, record))
db.execute('''CREATE VIEW clean AS
SELECT order_id, user_id, amount FROM (SELECT DISTINCT * FROM events) e
WHERE status = 'paid' AND version = (
  SELECT MAX(version) FROM events WHERE order_id = e.order_id
)''')
if db.execute('SELECT user_id FROM clean GROUP BY 1 HAVING COUNT(*)>1').fetchone():
    raise ValueError('У одного посетителя несколько покупок. Пересмотрите расчёт конверсии.')
rows = db.execute('SELECT * FROM clean ORDER BY order_id').fetchall()
with open('orders.csv', 'w', encoding='utf-8', newline='') as f:
    writer = csv.writer(f, lineterminator='\n')
    writer.writerow(['order_id', 'user_id', 'amount'])
    writer.writerows(rows)
print('Заказов', len(rows), 'Выручка', sum(r[2] for r in rows))
