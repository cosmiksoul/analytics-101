import csv

with open("next.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
for at in ("09:25", "09:30"):
    print(at, *[r["field"] for r in rows if r["available"] <= at])
print("При неверном отборе:", *[r["field"] for r in rows if r["event"] <= "09:25"])
duration = (10 * 60 + 5) - (9 * 60 + 25)
print(duration, duration - 5, duration > 40)

# Дорожная сводка пришла в 09:28. Отбор по времени замера ошибочно включит её в первый прогноз. Ровно 40 минут допустимы.
