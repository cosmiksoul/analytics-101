import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
for day, store in [('17', 'Сад'), ('24', 'Сад'), ('24', 'Сеть')]:
    group = [r for r in rows if r['created'] == day
             and (store == 'Сеть' or r['store'] == store)]
    live = [r for r in group if r['status'] == 'paid']
    print(day, store, [r['id'] for r in group],
          sum(int(r['rub']) for r in live), len(live), 'из', len(group))

# Проверочные ответы для коллеги — 10 000 ₽, две трети и № 243. У «Сада» 17 мая одна покупка № 175 на 3 000 ₽. За 24-е № 246 даёт 3 500 ₽, № 247 ждёт оплаты. Доля 1 из 2. При возврате должны восстановиться название сети, 10 000 ₽, снижение 2 000 ₽ и 5 из 7. Если скрыть долю, на второй вопрос придётся отвечать по списку заказов.
