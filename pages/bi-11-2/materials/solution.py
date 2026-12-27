import csv
with open('sunday.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))

def show(hour, cash=False, park=False):
    picked = []
    for r in rows:
        if cash and r['channel'] != 'Касса':
            continue
        if park and r['branch'] != 'Парк':
            continue
        if r['void_hour'] and int(r['void_hour']) <= hour:
            continue
        picked.append(r)
    print([r['id'] for r in picked], sum(int(r['amount']) for r in picked))

show(8)
show(8, park=True)
show(10, park=True)
show(10, cash=True, park=True)

# После выбора «Парка» из сводки уходят два заказа на общую сумму 2 200 ₽. Остаётся 5 000 ₽. Обновление ничего не меняет, потому что отменённый заказ относится к «Реке». При выборе кассы сумма уменьшается ещё на 1 000 ₽. Вот что можно ответить коллеге. «У меня в сводке на 08:00 были продажи обоих магазинов через кассу и сайт. Если взять только кассу “Парка” за воскресенье по данным на 10:00, у меня тоже получается 4 000 ₽».
