import csv

with open("dates.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(column):
    fixed, lost = [], []
    for r in rows:
        old = r["i1"] == r["expected"]
        new = r[column] == r["expected"]
        if old and not new:
            lost.append(r["id"])
        if not old and new:
            fixed.append(r["id"])
    return fixed, lost
from datetime import datetime, timedelta

sent = datetime(2026, 7, 31, 23, 59)
print("К7 ожидаем", sent.date() + timedelta(days=1))
for version in ("i2", "i3"):
    fixed, lost = compare(version)
    rollback = bool(set(lost) & {"К5", "К6"})
    print(version, "К1", "К1" in fixed, "откат", rollback)


# Прибавляем день к местной дате вопроса и получаем 1 августа. При расчёте от начала обработки вышло бы 2 августа. Любая новая ошибка в К5 или К6 запрещает выпуск. К1 должен возвращать 13 июля. И2 нарушает условие на К5, И3 по старой серии проходит. К7 ещё нужно предъявить новой версии.
