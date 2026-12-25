import csv

with open("pairs.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for limit in (6, 5):
    options = []
    for field, price in (("first", 4), ("rule", 5), ("second", 6)):
        if price <= limit:
            loss = sum(4 if r["task"] == "5" else 1
                       for r in rows if r[field] == "0")
            options.append((loss, price, field))
    print(limit, options, min(options)[2])

# Первый агент ошибся пять раз, в том числе в пятом вопросе. Штраф составил 4 + 4 = 8 баллов. При проверке кодом штраф равен 6 баллам, при работе двух агентов — 3. Если на письмо есть шесть единиц, выгоднее запустить двух агентов. При лимите в пять единиц на второго агента уже не хватает средств, поэтому выбираем проверку кодом.
