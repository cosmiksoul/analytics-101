import csv

with open("memory.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def address(order, minute):
    visible = [r for r in rows if r["order"] == order
               and int(r["minute"]) <= minute]
    if not visible:
        return None
    latest = max(visible, key=lambda r: int(r["version"]))
    return latest["address"]
for minute in (4, 5, 8):
    print(minute, address("81", minute), address("82", minute))
