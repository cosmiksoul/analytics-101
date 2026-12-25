import csv

with open("orders.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
rows = [r for r in rows if r["buyer"] == "Повторный"]
for threshold in [500, 1001]:
    fact = sum(int(r["amount"]) for r in rows)
    cuts = [int(r["amount"]) // 10 for r in rows if int(r["amount"]) >= threshold]
    print(threshold, "Факт", fact, "Сценарий", fact - sum(cuts), "Скидки", sum(cuts))

# Повторные покупки 16–17 апреля принесли 3 400 ₽. При прежних корзинах и скидке 10% от 500 ₽ вышло бы 3 100 ₽. Подходят № 83, 85 и 87. При пороге 1 001 ₽ останется скидка 150 ₽ по № 85, расчёт вырастет до 3 250 ₽. Реакцию покупателей мы не наблюдали.
