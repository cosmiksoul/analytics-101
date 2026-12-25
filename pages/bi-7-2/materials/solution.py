import csv
with open("stock.csv", encoding="utf-8") as file:
    rows = [r for r in csv.DictReader(file) if r["store"] == "Север"]
week = [r for r in rows if 6 <= int(r["day"]) <= 12]
end = [r for r in rows if r["day"] == "13"]
days = {r["day"] for r in week}
if len(days) != 7 or len(week) != 7:
    raise ValueError("Неполная неделя")
print("Продано", sum(int(r["sold"]) for r in week))
print("Осталось", sum(int(r["opening"]) for r in end))
morning = sum(int(r["opening"]) for r in week)
print("Среднее утром", round(morning / len(days), 2))
print("Клиенты", len({r["client"] for r in week}))
start = next(int(r["opening"]) for r in week if r["day"] == "6")
delta = sum(int(r["received"]) - int(r["sold"]) for r in week)
print("По движениям", start + delta)

# Север продал 14 кружек, осталось 8. Семь утренних остатков в сумме дают 75, среднее около 10,71. Разных клиентов пять. Продажи складываются по дням и складам. Остатки складываем по складам на один момент, по времени выбираем конец или считаем согласованное среднее. Номера клиентов объединяем без повторов. Если последнего снимка нет, расчёт 12 + 10 − 14 даёт восстановленный остаток 8, это нужно пометить.
