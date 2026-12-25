import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["day"] == "16"]
expected = {"Берег", "Коса"}
known = next(int(r["orders"]) for r in rows
             if r["as_of"] == "12:25" and r["store"] == "Берег")
for state, value in (("готов", 0), ("задержка", None)):
    available = [known] if value is None else [known, value]
    subtotal = sum(available)
    full = subtotal if len(available) == len(expected) else ""
    print(state, len(available), len(expected), subtotal, full, sep=",")

# При нуле готовы 2 из 2, известная сумма и итог по 26. Диспетчер уточнит у открытого пункта, почему заказов не было. При задержке готов 1 из 2, известно 26, поле итога пустое. В 12:25 уже проверяют передачу файла.
