from pathlib import Path
from datetime import datetime, timedelta
import csv

now = datetime.fromisoformat("2026-03-16T00:00:00Z")
results = []
with Path(__file__).with_name("copies.csv").open(encoding="utf8") as f:
    for row in csv.DictReader(f):
        created = datetime.fromisoformat(row["created"])
        deadline = created + timedelta(days=int(row["days"]))
        status = "в сроке"
        if now >= deadline:
            status = "исключение" if row["review"] else "кандидат"
        results.append(status)
        print(row["object"], deadline.date(), status, row["owner"], row["review"])
assert results == ["кандидат", "исключение", "в сроке", "в сроке"]
