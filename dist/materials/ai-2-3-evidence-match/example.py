import csv

with open("events.csv", encoding="utf-8") as f:
    rows = {r["id"]: r for r in csv.DictReader(f)}
def check(key, minutes, at):
    if key not in rows:
        return "нет кода"
    r = rows[key]
    if r["order"] != "820":
        return "заказ"
    if r["event"] != "показ":
        return "событие"
    if r["seen"] > at:
        return "время"
    return "совпало" if int(r["minutes"]) == minutes else "число"

for key in rows:
    print(key, check(key, 26, "15:10"))
