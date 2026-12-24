"""Три среза заказов. Запуск из папки с файлами shop.sqlite и history.sql."""
import sqlite3
from contextlib import closing
from pathlib import Path


with closing(sqlite3.connect("file:shop.sqlite?mode=ro", uri=True)) as db:
    queries = Path("history.sql").read_text(encoding="utf-8").strip().split(";")
    for query in queries:
        if not query.strip():
            continue
        for row in db.execute(query):
            print("  ".join(map(str, row)))
        print()
