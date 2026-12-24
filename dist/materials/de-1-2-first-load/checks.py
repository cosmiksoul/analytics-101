"""Запуск из папки урока. Опыт идёт в изолированной временной папке."""
import csv
import os
import runpy
import shutil
import sqlite3
from contextlib import closing, redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory


def check():
    with open("orders.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    with redirect_stdout(StringIO()):
        code = runpy.run_path("load.py")
    total = code["total"]
    assert total(rows) == 6500
    assert total(rows[::-1]) == 6500
    invalid = [
        ([r for r in rows if r["order_id"] != "1017"], "Нет заказов"),
        (rows + [rows[-1]], "Дубль"),
        ([dict(rows[0], amount="286000"), *rows[1:]], "Проверьте заказ"),
        ([dict(rows[0], status="refunded"), *rows[1:]], "Неизвестный статус"),
        ([], "Нет заказов"),
    ]
    for batch, message in invalid:
        try:
            total(batch)
        except ValueError as error:
            assert message in str(error)
        else:
            raise AssertionError(f"Пропущена ошибка {message}")
    # Намеренная граница теста. Сам реестр не подтверждает статус заказа.
    assert total([dict(r, status="paid") for r in rows]) == 9360
    with closing(sqlite3.connect("mart.sqlite")) as db:
        # Проверяем сохранение последней версии после повтора, пропуска и старого файла.
        assert db.execute("SELECT * FROM daily").fetchall() == [("2026-03-08", "2026-03-12", 6500)]
        publish = code["publish"]
        for batch, _ in invalid:
            try:
                publish(db, batch, "2026-03-13")
            except ValueError:
                pass
            else:
                raise AssertionError("Некорректная поставка принята")
        assert db.execute("SELECT * FROM daily").fetchall() == [("2026-03-08", "2026-03-12", 6500)]
        publish(db, rows, "2026-03-13")
        assert db.execute("SELECT * FROM daily").fetchall() == [("2026-03-08", "2026-03-13", 6500)]


if __name__ == "__main__":
    original = Path.cwd()
    with TemporaryDirectory() as tmp:
        for name in ("load.py", "orders.csv"):
            shutil.copy2(name, tmp)
        try:
            os.chdir(tmp)
            check()
        finally:
            os.chdir(original)
    print("Проверки пройдены.")
