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

# В 09:35 последний день с полными данными — 14 июня, сумма за него 1 000 ₽. В расчёт на 09:30 за 15 июня вошли только 1 200 ₽ Севера. Ждём Юг, следующая проверка в 10:00. В 10:05 уже видны заказы № 203, 204, 205 и 206 из обоих магазинов на 2 000 ₽. Данные за 15 июня полны, предупреждение можно снять.
