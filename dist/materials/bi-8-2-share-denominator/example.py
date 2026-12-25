import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
point = [r for r in rows if r["store"] == "Север"]
chosen = [r for r in point if r["category"] == "Чай"]
part = sum(int(r["amount"]) for r in chosen)
for title, group in [("Выбор", chosen), ("Точка", point), ("Сеть", rows)]:
    base = sum(int(r["amount"]) for r in group)
    share = f"{100 * part / base:.2f}%" if base else "нет доли"
    print(title, part, "/", base, share.replace(".", ","))
