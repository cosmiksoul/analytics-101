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

# На все письма модель А потратит 12 единиц и даст десять верных ответов. Модель Б потратит 48 и дважды выдумает адрес. Если поручить Б только сложные письма, а остальные передать А, получим двенадцать верных ответов за 33 единицы. Если к сложным добавить письма без сведений об адресе, потратим 42 единицы и снова получим два выдуманных адреса. Выбираем третий вариант.
