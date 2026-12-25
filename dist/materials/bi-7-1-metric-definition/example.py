import csv
cutoff = "2026-07-02"
def june(day):
    return "2026-06-01" <= day < "2026-07-01"

active, payments = {}, {}
with open("events.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        key = row["order"]
        amount = int(row["amount"])
        paid = row["paid"]
        cancelled = row["cancelled"]
        if paid and paid < cutoff:
            if june(row["created"]) and not (cancelled and cancelled < cutoff):
                active[key] = amount
            if june(paid):
                payments[key] = amount
for name, data in [("Заказы", active), ("Оплаты", payments)]:
    print(name, *data, "Итого", sum(data.values()))
