import csv

with open("arrivals.csv", encoding="utf-8") as file:
    arrived = {r["point"]: r["arrived"] for r in csv.DictReader(file)}
with open("receipts.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
arrived["Юг"] = "09:40"
runs = ["08:40", "09:30", "10:00"]
for opened in ["09:00", "09:20", "09:35", "10:05"]:
    run = max(t for t in runs if t <= opened)
    ready = {p for p, t in arrived.items() if t <= opened}
    used = {p for p, t in arrived.items() if t <= run}
    value = sum(int(r["amount"]) for r in rows if r["day"] == "15" and r["point"] in used)
    day = 15 if used == {"Север", "Юг"} else 14
    print(opened, "Расчёт", run, "Есть", len(ready), "Вошло", len(used), "За 15-е", value, "Полный день", day)
print("Заказы последней версии", [r["order"] for r in rows if r["day"] == "15" and r["point"] in used])

# В 09:35 полностью проверено 14 июня на 1 000 ₽. За 15 июня в расчёте 09:30 один Север на 1 200 ₽. Ждём Юг, сравнение отложено. Следующая проверка в 10:00. В 10:05 видны обе точки, № 203, 204, 205, 206 на 2 000 ₽. Можно показать 15 июня как полный день и снять предупреждение.
