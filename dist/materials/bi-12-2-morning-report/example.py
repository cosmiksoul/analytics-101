import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
for store in ['Сеть', 'Парк', 'Река', 'Сад']:
    group = [r for r in rows if r['created'] == '24'
             and (store == 'Сеть' or r['store'] == store)]
    paid = [r for r in group if r['status'] == 'paid']
    ids = [r['id'] for r in paid]
    print(store, ids, len(paid), 'из', len(group),
          'на', sum(int(r['rub']) for r in paid), 'руб.')
