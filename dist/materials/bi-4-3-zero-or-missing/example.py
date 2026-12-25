import csv

with open("morning.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["day"] == "16"]
expected = {"Берег", "Коса"}
print("Версия,Готово,Ожидаем,Известно,Итог")
for time in ("12:00", "12:25"):
    ready = {r["store"]: int(r["orders"]) for r in rows
             if r["as_of"] == time and r["state"] == "готов"}
    subtotal = sum(ready.values())
    result = subtotal if ready.keys() == expected else ""
    print(time, len(ready), len(expected), subtotal, result, sep=",")
