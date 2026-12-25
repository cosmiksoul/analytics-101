"""Проверка рекомендации при разных тарифах, покупательское поведение фиксировано."""
import csv
from statistics import mean, variance
from math import sqrt

with open('pilot.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == len({row['user_id'] for row in rows}) == 4000
for price in [50, 80, 200]:
    a = [250 * int(r['paid']) for r in rows if r['arm'] == 'A']
    b = [(250-price) * int(r['paid']) for r in rows if r['arm'] == 'B']
    assert len(a) == len(b) == 2000
    diff = mean(b) - mean(a)
    err = 1.96 * sqrt(variance(a)/len(a) + variance(b)/len(b))
    print(f'{price} {diff:.2f} [{diff-err:.2f}, {diff+err:.2f}]')
