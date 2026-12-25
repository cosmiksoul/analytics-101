import csv

with open("timings.csv", encoding="utf-8") as file:
    records = list(csv.DictReader(file))
parts = ["read", "compute", "transfer", "draw"]
for row in records:
    if row["charts"] == "3":
        seconds = sum(int(row[p]) for p in parts)
        print(row["source"], row["visit"], seconds, "с")
for name in ["receipts.csv", "daily.csv"]:
    with open(name, encoding="utf-8") as file:
        group = [r for r in csv.DictReader(file) if r["day"] == "15" and r["point"] == "Север"]
        print(name, sum(int(r["amount"]) for r in group), [r.get("order", "Итог") for r in group])

# При трёх графиках первый показ по заказам занимает 54 секунды, по готовым итогам 16. Повторный с сохранённым результатом в обоих случаях 11 секунд. Для сводки выбираем итог по дню и точке на 1 200 ₽. По переходу с теми же условиями открываем № 203 на 500 ₽ и № 205 на 700 ₽. Одной суммы сети за день для этого мало.
