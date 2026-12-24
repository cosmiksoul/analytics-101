import csv
from statistics import median, mean

with open('train.csv', encoding='utf-8') as file:
    rows = list(csv.DictReader(file))
def groups(km):
    return 'near' if km < 3 else 'far'
times = {'near': [], 'far': []}
for row in rows:
    y = 90 if row['order_id'] == '412' else int(row['minutes'])
    times[groups(float(row['km']))].append(y)
model = {g: median(a) for g, a in times.items()}
print("Дальние:", model['far'], mean(times['far']))
print("Ровно 3 км:", model[groups(3)])
print("MAE:", mean(abs(y - model[g]) for g, a in times.items() for y in a))

# Самое большое значение осталось последним в ряду. Промах по нему вырос на 30 минут. На десять заказов прибавка составила 3 минуты в среднем.
