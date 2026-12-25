import csv

def find(order, kind, now):
    with open("events.csv", encoding="utf-8") as file:
        rows = [r for r in csv.DictReader(file)
                if r["order"] == order
                and r["kind"] == kind
                and r["known"] <= now]
    if not rows:
        return "нет подтверждения"
    if len(rows) > 1:
        return "проверить записи"
    return int(rows[0]["minutes"])

for now in ("11:58", "12:00", "12:05"):
    print(now, find("1313", "shown", now),
          find("1313", "actual", now))
