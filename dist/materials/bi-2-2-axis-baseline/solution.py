import csv

with open("departments.csv", encoding="utf-8") as file:
    share = {r["department"]: 100 * int(r["paid"]) / int(r["orders"])
             for r in csv.DictReader(file)}

goal = 97
for name, value in share.items():
    print(name, value, "%", value - goal, "п. п.")
print("Отношение дефицитов", (goal - share["Игры"]) / (goal - share["Книги"]))

# Для общего уровня оставьте шкалу 0–100% и подписи 94% и 96%. На шкале отклонений подпишите цель 97%, ноль означает её выполнение. У игр −3 п. п., у книг −1 п. п. Втрое различается величина недобора.
