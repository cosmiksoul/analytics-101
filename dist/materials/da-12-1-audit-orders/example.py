import csv
import sqlite3

db = sqlite3.connect(':memory:')
db.execute('CREATE TABLE visitors(user_id INTEGER PRIMARY KEY, week INTEGER, segment TEXT)')
db.execute('CREATE TABLE events(order_id INTEGER, user_id INTEGER, amount INTEGER, version INTEGER, status TEXT)')

for name in ['visitors', 'events']:
    with open(name + '.csv', encoding='utf-8') as f:
        rows = csv.reader(f)
        fields = ','.join('?' for _ in next(rows))
        db.executemany(f'INSERT INTO {name} VALUES ({fields})', rows)

with open('ledger.sql', encoding='utf-8') as f:
    for week, orders, revenue in db.execute(f.read()):
        print(week, orders, revenue)
