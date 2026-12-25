import csv

with open("load.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def compare(row):
    n, peak, hours = [int(row[k]) for k in ("count", "peak", "hours")]
    prices = {}
    if row["external"] == "1" and peak <= 900 and n <= 720 * 900:
        prices["Сервис"] = n * 8
    if peak <= 400 and n <= hours * 400:
        prices["Свой"] = 600000 + n * 2
    if not prices:
        return "Нет варианта"
    best = min(prices.values())
    return [k for k in prices if prices[k] == best], best / 10

for row in rows[:3]:
    print(row["month"], compare(row))
