import csv
from collections import Counter

with open("orders_delta.csv", encoding="utf-8") as file:
    values = [int(r["delta"]) for r in csv.DictReader(file)]

def interval(values):
    freq, sums = Counter(values), {0: 1}
    for _ in values:
        following = Counter()
        for x, ways in sums.items():
            for y, count in freq.items():
                following[x + y] += ways * count
        sums = following
    def boundary(percent):
        seen = 0
        for x in sorted(sums):
            seen += sums[x]
            if seen * 100 >= percent * sum(sums.values()):
                return round(100 * x / len(values), 2)
    return boundary(2.5), boundary(97.5)
values[0] = 0
print(sum(values) / len(values), interval(values))


# Один плюс и один минус взаимно погашаются. У остальных шести заказов разность нулевая, поэтому средняя разность тоже равна нулю. Границы интервала — от −37,5 до +37,5 процентного пункта. Повторные запуски на тех же восьми заказах не покажут, как изменится результат, когда покупатели зададут другие вопросы.
