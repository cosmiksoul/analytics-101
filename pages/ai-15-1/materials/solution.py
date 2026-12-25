import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

seen = [r for r in rows if int(r["reviewed"]) <= 14]
good = sum(int(r["solved"]) for r in seen)
print(round(100 * good / len(seen), 2))
print(good, good + len(rows) - len(seen))
for sample in (seen, rows):
    print(sum(int(r["person"]) for r in sample))

# Шесть из семи дают 85,71% среди проверенных. Для всей десятки возможны от шести до девяти удач. Из трёх обращений с участием человека разобрано только одно. Судить по нему о работе всей смены рано.
