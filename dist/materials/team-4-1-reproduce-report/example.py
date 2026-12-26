"""Воспроизводим четыре учебных запуска. Внешних подключений нет."""
from pathlib import Path
import csv
import sqlite3

HERE = Path(__file__).resolve().parent
PARAMS = {"point": "R", "start": "2026-05-14 18:00", "end": "2026-05-14 19:00"}
SQL_B = (HERE / "report.sql").read_text(encoding="utf-8").strip()
SQL_A = SQL_B.removesuffix(";") + "\n  AND closed_at < :end;"
EXPECTED = {
    ("A", 15): (4, 36, 9),
    ("A", 16): (5, 51, 10.2),
    ("B", 15): (5, 60, 12),
    ("B", 16): (6, 75, 12.5),
}


def run(day, query):
    with (HERE / f"visits-{day}.csv").open(encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE visits (visit_id TEXT, point_id TEXT, ticket_at TEXT, closed_at TEXT)")
    db.executemany("INSERT INTO visits VALUES (:visit_id,:point_id,:ticket_at,:closed_at)", rows)
    return db.execute(query, PARAMS).fetchone()


for version, query in (("A", SQL_A), ("B", SQL_B)):
    for day in (15, 16):
        result = run(day, query)
        print(version, day, result)
        assert result == EXPECTED[version, day]
print("Четыре расчёта совпали.")
