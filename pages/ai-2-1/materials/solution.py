import csv
from itertools import zip_longest

with open("messages.csv", encoding="utf-8") as f:
    data = {r["key"]: r for r in csv.DictReader(f)}

def compare(left, right):
    for i, (a, b) in enumerate(zip_longest(left, right), 1):
        if a != b:
            return i, a, b
    return "Совпало"
keys = ["И", "Д", "Г4", "В"]
i, missing, _ = compare(keys, ["И", "Д", "В"])
print(i, data[missing])
print("Нет текста", [k for k in keys if k not in data])

# Третьим шло сообщение Г4 с ролью record и текстом «П7 сегодня до 20:00». Из выписки видно, какой пункт проверила программа. Называл ли его сам покупатель, без текста Д установить нельзя.
