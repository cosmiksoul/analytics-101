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

# Если «Коса» подтвердила ноль, отчитались оба пункта. За утро в сети приняли 26 заказов. Диспетчеру стоит выяснить, почему в открытом пункте заказов не было. Если файл задержался, отчитался один пункт из двух. Известно о 26 заказах «Берега». Итог по сети оставляем пустым и проверяем, где задержался файл.
