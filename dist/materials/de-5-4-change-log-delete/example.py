import json
from pathlib import Path
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INTEGER PRIMARY KEY, status TEXT NOT NULL);
CREATE TABLE checkpoint(next_offset INTEGER NOT NULL);
INSERT INTO checkpoint VALUES (0);
""")
log = [json.loads(line) for line in Path("events.jsonl").read_text().splitlines()]

def position():
    return db.execute("SELECT next_offset FROM checkpoint").fetchone()[0]

def apply(record):
    offset = record["offset"]
    if record["partition"] != 0 or offset > position():
        raise ValueError("Нарушен порядок учебного журнала")
    if offset < position():
        print("Повтор позиции", offset)
        return
    key = record["key"]["id"]
    value = record["value"]
    with db:
        if value is not None:
            event = value["payload"]
            if event["op"] == "d":
                db.execute("DELETE FROM orders WHERE id=?", (key,))
            elif event["op"] in ("r", "c", "u"):
                row = event["after"]
                if row["id"] != key:
                    raise ValueError("Ключ сообщения расходится со строкой")
                db.execute("""
                    INSERT INTO orders VALUES (?,?)
                    ON CONFLICT(id) DO UPDATE SET status=excluded.status
                """, (key, row["status"]))
            else:
                raise ValueError("Неизвестная операция")
        db.execute("UPDATE checkpoint SET next_offset=?", (offset+1,))

def state():
    return dict(db.execute("SELECT id,status FROM orders ORDER BY id"))

for record in log[:2]:
    apply(record)
print("Снимок:", state(), "дальше", position())
try:
    apply(log[3])  # Пробуем пропустить вставку 1082.
except ValueError:
    assert position() == 2
else:
    raise AssertionError("Пропуск не замечен")
for record in log[2:5]:
    apply(record)
print("После удаления:", state(), "дальше", position())
apply(log[4])  # Подтверждение потерялось, сообщение выдано снова.
apply(log[0])  # Старое состояние того же заказа из снимка.
apply(log[5])
print("Сверка:", state(), "дальше", position())
source = json.loads(Path("current.json").read_text())
assert state() == {row["id"]: row["status"] for row in source}
assert position() == 6
