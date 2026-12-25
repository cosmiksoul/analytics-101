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

# Коллега должен получить 10 000 ₽ по сети, долю оплат 2 из 3 в «Парке» и найти отменённый заказ № 243. В «Саду» 17 мая был один заказ № 175 на 3 000 ₽. За 24 мая в списке два заказа. Оплатили только № 246 на 3 500 ₽, заказ № 247 на 500 ₽ ещё ждёт оплаты. После возврата к сети должны восстановиться заголовок, сумма 10 000 ₽, снижение на 2 000 ₽ и доля оплат 5 из 7. Если скрыть долю, на второй вопрос придётся отвечать по списку заказов.
