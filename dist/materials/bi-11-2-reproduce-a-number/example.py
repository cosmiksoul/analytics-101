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
show(8, cash=True)
show(10, cash=True)
show(10, cash=True, park=True)
