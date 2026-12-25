import csv

with open("mix.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def score(weights, results):
    total = sum(int(r["n"+weights]) for r in rows)
    value = 0
    for r in rows:
        share = int(r["n"+weights]) / total
        rate = int(r["y"+results]) / int(r["n"+results])
        value += share * rate
    return round(100 * value, 2)

for t in "01":
    rates = [int(r["y"+t]) / int(r["n"+t]) for r in rows]
    print(t, round(100 * sum(rates) / len(rates), 2))

# При равном весе обе недели дают 77,5%. В реальной почте доля решений сократилась с 88% до 73% на фоне роста доли возвратов с 20% до 60%. Среди самих возвратов успех снизился с 60% до 55%, стоит проверить обращения по комплектам.
