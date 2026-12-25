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


# «Разрешайте выдачу только для готового заказа в открытом пункте и укажите час закрытия. Начните с решения, при сборке попросите подождать, при нехватке сведений уточните нужное поле». Для 54 требуется уточнить готовность. Для 52 остаётся «пока нельзя», для 53 нужно узнать часы.
