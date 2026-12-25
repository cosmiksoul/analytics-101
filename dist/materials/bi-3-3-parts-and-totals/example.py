import csv

def share(part, total):
    return f"{100 * part / total:.2f}%" if total else "нет продаж"

web = total = 0
with open("channels.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        parts = [int(row[k]) for k in ("counter", "web", "phone")]
        amount = int(row["total"])
        if sum(parts) != amount:
            raise ValueError(row["week"])
        print(row["week"], parts[1], amount, share(parts[1], amount))
        web += parts[1]
        total += amount
print("Весь период", web, total, share(web, total))
