import csv
from datetime import datetime, timedelta, timezone
from collections import Counter

zone = timezone(timedelta(hours=3))
start = 0
with open("times.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
for role in ["created", "paid"]:
    months = Counter()
    for row in rows:
        local = datetime.fromisoformat(row[role]).astimezone(zone)
        day = (local - timedelta(hours=start)).date()
        months[day.strftime("%Y-%m")] += int(row["amount"])
    print(role, months["2026-06"], months["2026-07"], sum(months.values()))
