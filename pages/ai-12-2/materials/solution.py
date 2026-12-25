import csv

with open("load.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(row):
    n, peak, hours = [int(row[k]) for k in ("count", "peak", "hours")]
    prices = {}
    if row["external"] == "1" and peak <= 900 and n <= 720 * 900:
        prices["Сервис"] = n * 7
    if peak <= 400 and n <= hours * 400:
        prices["Свой"] = 600000 + n * 2
    if not prices:
        return "Нет варианта"
    best = min(prices.values())
    return [k for k in prices if prices[k] == best], best / 10

print(600000 // (7 - 2))
for row in (rows[0], rows[3]):
    print(row["month"], compare(row))
print("Недостаток мощности", 200000 - 480 * 400)

# Разница ставок 0,5, поэтому равенство наступит при 120 000 обращений. Для первого месяца оба способа стоят по 84 000. При ремонте пиковый час проходит проверку, но за 480 часов установка завершит только 192 000 запросов. Не хватает мощности для 8 000. Сервис разрешён, его цена 140 000.
