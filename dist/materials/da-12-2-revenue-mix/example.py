import csv
from collections import defaultdict

with open('orders.csv', encoding='utf-8') as f:
    paid = {}
    for row in csv.DictReader(f):
        uid = row['user_id']
        if uid in paid:
            raise ValueError(f'Повтор покупателя {uid}')
        paid[uid] = int(row['amount'])

groups = defaultdict(list)
with open('visitors.csv', encoding='utf-8') as f:
    for row in csv.DictReader(f):
        key = row['week'], row['segment']
        groups[key].append(paid.get(row['user_id'], 0))

for key, amounts in sorted(groups.items()):
    print(*key, len(amounts), sum(amounts), sum(amounts) / len(amounts))
