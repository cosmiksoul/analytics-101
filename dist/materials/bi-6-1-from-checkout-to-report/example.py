import csv
with open("orders.csv", encoding="utf-8") as file:
    orders = list(csv.DictReader(file))
base = sum(int(r["amount"]) for r in orders if r["paid_before"] == "1")
stages = ["Журнал", "Витрина", "Расчёт", "Экран"]
value = dict.fromkeys(stages, base)
with open("morning.csv", encoding="utf-8") as file:
    events = list(csv.DictReader(file))
for e in sorted(events, key=lambda x: x["time"]):
    if e["time"] > "08:00":
        break
    i = stages.index(e["stage"])
    if i == 0:
        value["Журнал"] = sum(int(r["amount"]) for r in orders)
    else:
        value[stages[i]] = value[stages[i-1]]
for name in stages:
    print(name, value[name])
