import csv
with open("orders.csv", encoding="utf-8") as file:
    orders = list(csv.DictReader(file))
base = sum(int(r["amount"]) for r in orders if r["paid_before"] == "1")
stages = ["Журнал", "Витрина", "Расчёт", "Экран"]
value = dict.fromkeys(stages, base)
with open("morning.csv", encoding="utf-8") as file:
    events = list(csv.DictReader(file))
for event in events:
    if event["stage"] == "Витрина":
        event["time"] = "07:45"
    if event["stage"] == "Экран":
        event["time"] = "07:48"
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

# Журнал, витрина и готовый расчёт уже дают 2 600 ₽. На экране ещё 1 400 ₽, поскольку в 07:48 использован прежний результат. Достаточно опубликовать расчёт, готовый с 07:50.
