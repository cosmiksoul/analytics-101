import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
for states in [('paid',), ('paid', 'void')]:
    def sales(day, store):
        return sum(int(r['rub']) for r in rows
                   if r['created'] == day and r['store'] == store
                   and r['status'] in states)
    changes = {s: sales('24', s)-sales('17', s)
               for s in sorted({r['store'] for r in rows})}
    print(states, changes)
    print('Первый звонок:', min(changes, key=changes.get))

# По заказам на утро 25 мая, 07:30, сеть перешла с 12 000 на 10 000 ₽. Сначала проверяют «Парк» с потерей 2 000 ₽. С отменами получим 13 000 ₽ за 24 мая, у «Парка» рост, остаётся звонить в «Реку». В файле заказов строка описывает покупку, в журнале — день. По дню сравниваем количество всех заказов. При недостаче сохраняем старую версию с предупреждением.
