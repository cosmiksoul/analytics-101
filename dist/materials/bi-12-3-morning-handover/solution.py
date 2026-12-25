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

# В 07:40 оставляем срез 07:30 с предупреждением об отсутствии № 246 и № 247 и пересмотре № 172. На 07:50 проверили все 18 номеров и изменения полей. По сети за оба воскресенья по 10 000 ₽, за 24 мая оплачены 5 из 7. Поправка за 17 мая связана с отменой № 172. В «Реке» уточним, что заказывали покупатели в каждое из воскресений. Число оплат осталось тем же, а средняя сумма покупки снизилась с 2 000 до 1 750 ₽. По одной паре дней о спросе судить рано.
