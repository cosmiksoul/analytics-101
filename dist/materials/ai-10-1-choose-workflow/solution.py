import csv

with open("methods.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def choose(task, threshold):
    suitable = [r for r in rows if r["task"] == task
                and int(r["success"]) >= threshold]
    if not suitable:
        return "Нет подходящего способа"
    best = min(suitable, key=lambda r: (int(r["steps"]), int(r["ms"])))
    return best["method"], best["ms"]

for task in ("Кнопка", "Письмо", "Неясно"):
    print(task, choose(task, 9))

# Для кнопки хватает функции, которая отвечает за 40 мс. Для письма с пояснением подходит цепочка за 210 мс. На неоднозначных обращениях лучший результат — восемь из десяти. Здесь ни один вариант не проходит. При работе с кнопкой агент однажды переспросил уже известный номер. Покупатель потратил время и так и не узнал статус.
