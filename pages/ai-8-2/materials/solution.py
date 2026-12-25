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

# По сноске S1 на странице 1 доплата в обоих случаях полагается за один килограмм. Откроем таблицу 4 документа Т-8 в редакции 2. Для срочной доставки в центр на странице 1 берём R1 C4 и R1 C5. Получаем 220 + 40 = 260 ₽. Для обычной доставки на юг на странице 2 берём R3 C2 и R3 C3. Получаем 190 + 40 = 230 ₽.
