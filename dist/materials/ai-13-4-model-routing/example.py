import csv

with open("mail.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def score(to_b, fee):
    cost = good = invented = 0
    for row in rows:
        model = "B" if row["kind"] in to_b else "A"
        cost += fee + (4 if model == "B" else 1)
        ok = int(row[model])
        good += ok
        if row["kind"] == "missing" and not ok:
            invented += 1
    print(cost, good, invented)

score({"complex"}, 1)
