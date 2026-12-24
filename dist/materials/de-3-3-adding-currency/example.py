from datetime import datetime, timezone
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE bills(id INTEGER PRIMARY KEY, cents INTEGER NOT NULL)")
old = "INSERT INTO bills(id,cents) VALUES (?,?)"
db.executemany(old, [(1017, 286000), (1068, 446000)])
db.execute("""ALTER TABLE bills ADD COLUMN currency TEXT
              CHECK (currency IN ('RUB','BYN'))""")
db.execute(old, (1082, 204000))

def missing():
    return [r[0] for r in db.execute(
        "SELECT id FROM bills WHERE currency IS NULL ORDER BY id")]

print("После старой загрузки:", missing())
db.execute("UPDATE bills SET currency='RUB' WHERE id IN (1017,1068)")
assert missing() == [1082]
print("До последней сверки:", missing())

# Пришло подтверждение по третьему чеку. Старый загрузчик остановлен.
db.execute("UPDATE bills SET currency='RUB' WHERE id=1082")
db.execute("INSERT INTO bills VALUES (9001, 5000, 'BYN')")
assert missing() == []
db.execute("""CREATE TABLE checked(
    id INTEGER PRIMARY KEY, cents INTEGER NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('RUB','BYN'))
) STRICT""")
db.execute("INSERT INTO checked SELECT id,cents,currency FROM bills")
rows = db.execute("""SELECT currency,SUM(cents) FROM checked
                     GROUP BY currency ORDER BY currency""").fetchall()
print("По валютам:", rows)
assert rows == [('BYN', 5000), ('RUB', 936000)]
stamp = datetime.fromisoformat("2026-03-09T00:09:59+03:00")
print("В UTC:", stamp.astimezone(timezone.utc).isoformat())
