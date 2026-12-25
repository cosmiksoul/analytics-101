import csv

with open("events.csv", encoding="utf-8") as f:
    rows = {r["id"]: r for r in csv.DictReader(f)}
for at in ("15:11", "15:13"):
    values = {int(r["minutes"]) for r in rows.values()
              if r["order"] == "820" and r["event"] == "показ" and r["seen"] <= at}
    print(at, sorted(values), "ответить" if len(values) == 1 else "уточнить")


# В 15:11 есть лишь 26 минут. В 15:13 одновременно видны 26 и 28. Нужна проверка у оператора. Можно спросить, есть ли отметка об официальной замене Ж5 записью Ж7.
