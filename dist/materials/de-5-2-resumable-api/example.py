import sqlite3
from tempfile import TemporaryDirectory
from pathlib import Path
from client import collect

# Контракт тестового API. Одна запись на страницу, снимок v1.
pages = {
    "start": {"orders": [[1017, 2860]], "next": "c1"},
    "c1": {"orders": [[1068, 4460]], "next": "c2"},
    "c2": {"orders": [[1082, 2040]], "next": None},
}
attempts = []

def fake_get(cursor):
    attempts.append(cursor)
    if cursor == "c2" and attempts.count(cursor) == 1:
        return 429, "2", {}
    return 200, None, pages[cursor]

if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "demo.sqlite"
        db = sqlite3.connect(path)
        collect(db, fake_get, pause=lambda _: None, page_budget=2)
        db.close()

        db = sqlite3.connect(path)
        print("Возобновляем с", db.execute("SELECT cursor FROM state").fetchone()[0])
        collect(db, fake_get, pause=lambda t: print("Пауза, секунд:", t))
        collect(db, fake_get)  # После завершения новых запросов нет.
        rows = db.execute("SELECT * FROM orders ORDER BY id").fetchall()
        print("Заказы:", rows)
        assert rows == [(1017, 2860), (1068, 4460), (1082, 2040)]
        assert attempts == ["start", "c1", "c2", "c2"]
        db.close()
