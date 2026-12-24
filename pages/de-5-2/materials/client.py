from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from math import ceil
from time import sleep

def delay(value, attempt):
    if value is None:
        return 2**(attempt-1)
    if value.isascii() and value.isdigit():
        return int(value)
    when = parsedate_to_datetime(value)
    return max(0, ceil((when - datetime.now(timezone.utc)).total_seconds()))

def collect(db, get, pause=sleep, page_budget=10):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, amount INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS state(slot INTEGER PRIMARY KEY, cursor TEXT);
        INSERT OR IGNORE INTO state VALUES (1,'start');
    """)
    for _ in range(page_budget):
        cursor = db.execute("SELECT cursor FROM state WHERE slot=1").fetchone()[0]
        if cursor is None:
            return
        for attempt in (1, 2, 3):
            status, retry, body = get(cursor)
            print("GET", cursor, "попытка", attempt, "ответ", status)
            if status == 200:
                break
            if status != 429 or attempt == 3:
                raise RuntimeError((cursor, status))
            seconds = delay(retry, attempt)
            if seconds > 30:
                raise RuntimeError("Отложите запуск до разрешённого времени")
            pause(seconds)
        rows, following = body["orders"], body["next"]
        if following == cursor or not (following is None or isinstance(following, str)):
            raise ValueError("курсор")
        with db:
            for key, value in rows:
                if type(key) is not int or key <= 0 or type(value) is not int or value < 0:
                    raise ValueError("поля")
                db.execute("INSERT OR IGNORE INTO orders VALUES (?,?)", (key, value))
                saved = db.execute("SELECT amount FROM orders WHERE id=?", (key,)).fetchone()
                if saved != (value,):
                    raise ValueError("разные суммы одного заказа в снимке")
            db.execute("UPDATE state SET cursor=? WHERE slot=1", (following,))
