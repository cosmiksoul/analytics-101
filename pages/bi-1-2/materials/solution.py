import csv

with open("daily.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
sales = {(r["cut"], r["day"]): int(r["sales"]) for r in rows}
assert len(sales) == len(rows)
days = sorted({r["day"] for r in rows})
old, new = "09", "12"

change = 0
for day in days:
    diff = sales[new, day] - sales[old, day]
    print(day, diff)
    change += diff

def total(cut):
    return sum(sales[cut, d] for d in days)

print(total(old), total(new), change)
assert change == total(new) - total(old)

with open("orders.csv", encoding="utf-8") as file:
    for r in csv.DictReader(file):
        if r["day"] == "2026-03-08":
            delta = int(r["amount"]) * (
                (r["s12"] == "paid") - (r["s09"] == "paid"))
            if delta:
                print(r["order_id"], delta)

# Между 9 и 12 марта продажи за три дня снизились на 4 120 ₽. За 6 марта убыло 5 720 ₽, за 7 марта изменений нет. За 8 марта к сумме добавилось 4 460 ₽ по № 1068 и выбыло 2 860 ₽ по № 1017. Вместе это прибавка в 1 600 ₽.
