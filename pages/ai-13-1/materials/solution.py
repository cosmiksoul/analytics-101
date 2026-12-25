import csv
from math import ceil
from statistics import median

free = [0]
delays = []
with open("arrivals.csv", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        at = int(row["second"])
        j = free.index(min(free))
        start = max(at, free[j])
        free[j] = start + 2
        delays.append(free[j] - at)

pos = ceil(len(delays) * 0.95)
print(median(delays), sorted(delays)[pos - 1])
print(sum(t > 4 for t in delays))
print([i for i,t in enumerate(delays,1) if t > 4])
print(delays[-1] - 2)

# Первые 44 письма обработали без очереди. Последние шесть покупателей ждали 2, 4, 6, 8, 10 и 12 секунд. Срок превысили обращения 47–50. Это 4 из 50, или 8%. На 48-й позиции стоят 8 секунд. Из 12 секунд последнего покупателя 10 ушли на ожидание в очереди и 2 — на сам ответ.
