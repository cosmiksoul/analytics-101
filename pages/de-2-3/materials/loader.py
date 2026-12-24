import csv
from pathlib import Path

def amount(rows):
    if not rows:
        raise ValueError("пустой день")
    seen, total = set(), 0
    for key, status, price in rows:
        if not key or key in seen:
            raise ValueError("ошибка номера")
        if status not in ("paid", "cancelled") or not price.isdecimal():
            raise ValueError("ошибка данных")
        seen.add(key)
        if status == "paid":
            total += int(price)
    return total

def load(source, report):
    with Path(source).open(encoding="utf8", newline="") as f:
        result = amount(list(csv.reader(f)))
    Path(report).write_text(str(result), encoding="utf8")
    return result
