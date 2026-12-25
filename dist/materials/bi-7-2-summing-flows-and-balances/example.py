import csv
with open("stock.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
week = [r for r in rows if 6 <= int(r["day"]) <= 12]
end = [r for r in rows if r["day"] == "13"]
days = {r["day"] for r in week}
if len(days) != 7 or len(week) != 14:
    raise ValueError("Неполная неделя")
print("Продано", sum(int(r["sold"]) for r in week))
print("Осталось", sum(int(r["opening"]) for r in end))
morning = sum(int(r["opening"]) for r in week)
print("Среднее утром", round(morning / len(days), 2))
print("Клиенты", len({r["client"] for r in week}))
