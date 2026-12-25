import csv

before = after = 0
with open("orders.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        if row["day"] != "2026-03-06":
            continue
        amount = int(row["amount"])
        old = amount if row["s09"] == "paid" else 0
        new = amount if row["s10"] == "paid" else 0
        before += old
        after += new
        if new != old:
            print(row["order_id"], new - old)
print(before, after, after - before)
