import csv
from datetime import datetime, timedelta, timezone
from collections import Counter

zone = timezone(timedelta(hours=3))
start = 6
with open("times.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
for role in ["created", "paid"]:
    months = Counter()
    for row in rows:
        local = datetime.fromisoformat(row[role]).astimezone(zone)
        day = (local - timedelta(hours=start)).date()
        if row["order"] == "804":
            print("804", role, day)
        months[day.strftime("%Y-%m")] += int(row["amount"])
    print(role, months["2026-06"], months["2026-07"], sum(months.values()))
edge = datetime(2026, 7, 1, 6, 0, tzinfo=zone)
print("Ровно в шесть", (edge - timedelta(hours=start)).date())

# «Заказы по смене оформления» — июнь 3 100 ₽, июль 0 ₽. «Оплаты по смене платежа» — июнь 2 100 ₽, июль 1 000 ₽. В обоих названиях укажите начало смены в 06:00 по местному времени. Переходит № 804, оформленный за 15 минут до границы и оплаченный через 15 минут после. Итог каждого отчёта 3 100 ₽. Ровно в 06:00 начинается смена 1 июля.
