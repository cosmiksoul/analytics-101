import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
for store in ["Юг", "Север"]:
    print(store)
    point = [r for r in rows if r["store"] == store]
    chosen = [r for r in point if r["category"] == "Кофе"]
    part = sum(int(r["amount"]) for r in chosen)
    for title, group in [("Точка", point), ("Сеть", rows)]:
        base = sum(int(r["amount"]) for r in group)
        share = f"{100 * part / base:.2f}%" if base else "нет доли"
        print(title, part, "/", base, share.replace(".", ","))

# «Юг · кофе в продажах магазина за 16–17 апреля» — 500 из 2 000 ₽, или 25%. «Юг · кофе в продажах всей сети за 16–17 апреля» — 500 из 6 000 ₽, или 8,33%. Для Севера получим 2 500 из 4 000 ₽ и из 6 000 ₽, то есть 62,5% и 41,67%.
