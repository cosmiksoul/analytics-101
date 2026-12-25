import csv
with open('hours.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))

opened = False
for r in rows:
    n = int(r['orders'])
    if r['closed'] != '1' or n < 10:
        continue
    share = 100 * int(r['cancelled']) / n
    if share < 15:
        opened = False
    if share >= 15 and not opened:
        print('Проверить заказы к', r['hour'], 'часам')
        opened = True
