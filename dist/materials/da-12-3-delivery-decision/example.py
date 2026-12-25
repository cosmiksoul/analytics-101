import csv
from math import sqrt
from statistics import mean, variance

a, b = [], []
with open('pilot.csv', encoding='utf-8') as f:
    for row in csv.DictReader(f):
        paid = int(row['paid'])
        if row['arm'] == 'A':
            a.append(250 * paid)
        elif row['arm'] == 'B':
            b.append((250 - 80) * paid)
        else:
            raise ValueError(row['arm'])

diff = mean(b) - mean(a)
se = sqrt(variance(a) / len(a) + variance(b) / len(b))
print(f'Разница {diff:.2f} ₽ на человека')
print(f'Границы {diff-1.96*se:.2f} и {diff+1.96*se:.2f} ₽')
