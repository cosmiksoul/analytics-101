import csv
from collections import Counter

with open("receipts.csv", encoding="utf-8") as file:
    cash = list(csv.DictReader(file))
report = [dict(r, day="14") if r["order"] == "205" else dict(r) for r in cash]
for group in [cash, report]:
    for day in ["14", "15"]:
        print(day, sum(int(r["amount"]) for r in group if r["day"] == day))
print("Ключи совпали", Counter(r["order"] for r in cash) == Counter(r["order"] for r in report))
for source, target in zip(cash, report):
    if source != target:
        print("Перенос", source["order"], source["day"], target["day"])

# В копии 14 июня получится 1 700 ₽, 15 июня 1 300 ₽. Всего те же 3 000 ₽. Сверьте число строк и суммы по дням и точкам, частоту каждого номера с обеих сторон, затем поля каждого заказа. Пропуски, лишние номера, повторы, неверные даты и разницу даже в рубль здесь не допускаем.
