import csv
from collections import defaultdict

groups = defaultdict(list)
with open("instructions.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        groups[row["version"]].append(row)
def decide(status, close, now=16):
    if status == "сборка":
        return "no"
    if status is None or close is None:
        return "ask"
    return "yes" if status == "готов" and now < close else "no"

for key, status, close in [(52, "сборка", 19), (53, "готов", None), (54, None, 20)]:
    print(key, decide(status, close))


# «Если заказ готов и пункт открыт, сразу пригласите покупателя и укажите время закрытия. Пока заказ собирают, попросите подождать, а если данных не хватает, уточните, чего именно». Для заказа 54 нужно узнать, готов ли он. Для 52 ответ остаётся прежним — «пока нельзя». Для 53 нужно уточнить часы работы.
