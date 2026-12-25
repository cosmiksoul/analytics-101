"""Сравнение двух последовательностей подстановки."""
import csv
from collections import Counter

with open('visitors.csv', encoding='utf-8') as f:
    users = {u['user_id']: (int(u['week']), u['segment']) for u in csv.DictReader(f)}
visits = Counter(users.values())
revenue = Counter()
with open('orders.csv', encoding='utf-8') as f:
    for row in csv.DictReader(f):
        revenue[users[row['user_id']]] += int(row['amount'])

def total(mix, rates):
    return round(sum(visits[mix, s] * revenue[rates, s] / visits[rates, s]
                     for s in ['new', 'returning']))

for order in [(2, 1), (1, 2)]:
    start, middle, end = total(1, 1), total(*order), total(2, 2)
    print(start, middle, end, 'Шаги', middle-start, end-middle)
