import csv
from collections import Counter

def read(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

lines = read("lines.csv")
from collections import defaultdict
items = {r["sku"]: r["category"] for r in read("catalog.csv") if r["sku"] != "C1"}
days = {r["day"]: r["kind"] for r in read("calendar.csv")}
enriched = [(r["key"], days[r["day"]], items.get(r["sku"], "Неизвестно"),
             int(r["amount"])) for r in lines]
report = defaultdict(int)
for key, day, category, amount in enriched:
    report[day, category] += amount
print("До", len({r["key"] for r in lines}), sum(int(r["amount"]) for r in lines))
print("После", len({r[0] for r in enriched}), sum(report.values()))
for pair, amount in report.items():
    print(*pair, amount)
print("Суббота", sum(v for (d,c),v in report.items() if d == "Выходной"))

# Все пять разных ключей остаются по одному разу, сумма прежняя, 2 600 ₽. В пятницу книги дают 800 ₽ и ещё 400 ₽ попадают в «Неизвестно». В субботу у книг 600 ₽, у неизвестной категории 800 ₽. Итог субботы 1 400 ₽. До возврата C1 в каталог нельзя полагаться на полноту разбивки по отделам.
