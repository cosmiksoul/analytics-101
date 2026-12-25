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

# У первых 44 писем очереди нет. В последней шестёрке длительности равны 2, 4, 6, 8, 10 и 12 секундам. Номера 47–50 вышли за предел, это 8%. На позиции 48 стоит 8. Последний покупатель ждал старта десять секунд.
