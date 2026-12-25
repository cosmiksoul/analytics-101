import csv

def load(name):
    with open(name, encoding="utf-8") as file:
        return list(csv.DictReader(file))

def key(row):
    return row["table"], row["col"]

headers = {key(r): r for r in load("headers.csv")}
cells = load("cells.csv")

for zone, group in [("Центр", "Срочная"), ("Юг", "Обычная")]:
    total = 0
    for c in cells:
        h = headers[key(c)]
        if (c["zone"], h["group"]) != (zone, group):
            continue
        units = max(0, 6 - 5) if h["note"] == "S1" else 1
        total += units * int(c["price"])
        print("Т-8 ред. 2", c["table"], c["page"], c["row"],
              c["col"], c["price"], h["unit"], h["note"] or "—")
    print(zone, group, total)

# Обе ставки за дополнительный килограмм равны 40 ₽. В Т-8, редакции 2, таблице 4 на странице 1, R1 C4 и C5 дают 220 + 40 = 260 ₽. На странице 2, R3 C2 и C3 дают 190 + 40 = 230 ₽. Сноска S1 на странице 1 в обоих случаях оставляет один оплачиваемый килограмм.
