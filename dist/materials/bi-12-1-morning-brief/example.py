import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
ids = [r['id'] for r in rows]
assert len(ids) == len(set(ids)) == 18
for check in load('expected.csv'):
    day = check['day']
    group = [r for r in rows if r['created'] == day]
    assert len(group) == int(check['orders'])
    live = [r for r in group if r['status'] == 'paid']
    print(day, 'мая:', len(live), 'из', len(group),
          'на', sum(int(r['rub']) for r in live), 'руб.')
