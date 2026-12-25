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

# В файле заказов одна строка соответствует заказу, в контрольном журнале — дню. Сверяем число всех заказов по дате оформления. Если хотя бы одного не хватает, оставляем последнюю полную версию и предупреждаем о задержке. По данным на 07:30 25 мая заказы за 17 мая принесли 12 000 ₽, за 24 мая — 10 000 ₽. Первым звоним в «Парк», где сумма снизилась на 2 000 ₽. Если ошибочно включить отменённый заказ № 243, за 24 мая получится 13 000 ₽. Тогда в «Парке» мы увидим рост и позвоним в «Реку».
