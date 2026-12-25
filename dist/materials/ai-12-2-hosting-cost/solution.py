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

# Разница ставок равна 0,5 единицы. Чтобы покрыть постоянные расходы в 60 000 единиц, нужно 120 000 обращений. В первый месяц оба варианта стоят по 84 000. Во время ремонта сервер справится с пиковым часом, но за месяц обработает только 480 × 400 = 192 000 вопросов. Для оставшихся 8 000 времени нет. Внешний сервис разрешён и обойдётся в 140 000 единиц.
