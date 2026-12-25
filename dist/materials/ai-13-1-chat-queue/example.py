import csv
from math import ceil
from statistics import median

free = [0, 0]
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
