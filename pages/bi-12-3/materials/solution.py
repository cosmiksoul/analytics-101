import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
def ids(group):
    return {r['id'] for r in group}

assert len(rows) == len(ids(rows)) == 18
for file in ['partial.csv', 'fixed.csv']:
    batch = load(file)
    if ids(batch) != ids(rows) or len(batch) != len(rows):
        print(file, 'отложить обновление')
        continue
    for store in ['Сеть', 'Парк', 'Река', 'Сад']:
        money = []
        for day in ['17', '24']:
            part = [r for r in batch if r['created'] == day
                    and (store == 'Сеть' or r['store'] == store)]
            live = [r for r in part if r['status'] == 'paid']
            money.append(sum(int(r['rub']) for r in live))
        print(store, money, money[1]-money[0],
              'оплачено 24 мая:', len(live), 'из', len(part))

# В 07:40 оставляем на экране данные на 07:30. Предупреждаем, что в новом файле нет заказов № 246 и № 247, а у № 172 изменился статус. В 07:50 сверяем все 18 номеров и проверяем, какие поля изменились. Отмена № 172 уменьшила итог за 17 мая на 2 000 ₽. Теперь за оба воскресенья по сети выходит по 10 000 ₽. За 24 мая оплачены 5 заказов из 7. Первым делом спросим в «Реке», что покупатели заказывали в каждое из воскресений. Число оплат осталось тем же, а средняя сумма покупки снизилась с 2 000 до 1 750 ₽. По одной паре дней о спросе судить рано.
