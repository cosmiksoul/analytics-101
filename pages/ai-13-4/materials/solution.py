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

score(set(), 0)
score({"direct", "complex", "missing"}, 0)
score({"complex"}, 1)
score({"complex", "missing"}, 1)

# Расходы по порядку равны 12, 48, 33 и 42. Первое и третье решения укладываются в смету без опасных ошибок. Передача Б только писем с условиями дала двенадцать удач вместо десяти.
