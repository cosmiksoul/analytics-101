import csv

with open("events.csv", encoding="utf-8") as f:
    rows = {r["id"]: r for r in csv.DictReader(f)}
for at in ("15:11", "15:13"):
    values = {int(r["minutes"]) for r in rows.values()
              if r["order"] == "820" and r["event"] == "показ" and r["seen"] <= at}
    print(at, sorted(values), "ответить" if len(values) == 1 else "уточнить")


# В 15:11 журнал подтверждает один срок — 26 минут. К 15:13 в нём уже два значения — 26 и 28 минут. По времени поступления нельзя решить, какое из них верно. Спросите оператора, есть ли подтверждение, что Ж7 официально заменила Ж5.
