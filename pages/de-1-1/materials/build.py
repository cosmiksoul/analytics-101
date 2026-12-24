"""Сверяем запросы статьи и упражнение с исходной учебной базой DA 03."""
import sqlite3
from contextlib import closing


def build(m):
    m.versions = "Проверено на Python 3.11 и SQLite 3.53."
    m.extra = "Из папки урока выполните команду python report.py. Скрипт открывает shop.sqlite только для чтения. В history.sql те же запросы для запуска в SQLite. Сравните результат с разбором в practice.md."
    data = m.pdir.parents[1] / "data" / "shop" / "shop.sqlite"
    m.put("shop.sqlite", data.read_bytes())
    keys = ["history", "latest", "totals"]
    queries = [m.page_code(k) for k in keys]
    m.put("history.sql", "\n".join(queries))
    m.put("report.py", '''"""Три среза заказов. Запуск из папки с файлами shop.sqlite и history.sql."""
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
''')
    m.take("practice.md")
    with closing(sqlite3.connect(data.as_uri() + "?mode=ro", uri=True)) as db:
        for key, query in zip(keys, queries):
            out = "\n".join("  ".join(map(str, row)) for row in db.execute(query))
            m.same(key, out, m.page_out(key))
        exercise = db.execute(queries[-1].replace("03-08", "03-06")).fetchall()
        m.check("6 марта, число заказов и обе суммы", [r[1:] for r in exercise[:2]] == [(8, 27240), (8, 21520)])
    m.run(["python", "report.py"], expect="\n\n".join(m.page_out(k) for k in keys))
