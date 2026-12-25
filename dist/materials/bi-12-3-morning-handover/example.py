import csv

def load(file):
    with open(file, encoding='utf-8') as f:
        return list(csv.DictReader(f))

rows = load('base.csv')
def by_id(items):
    result = {r['id']: r for r in items}
    assert len(result) == len(items)
    return result

old = by_id(rows)
for file in ['partial.csv', 'fixed.csv']:
    new = by_id(load(file))
    print(file, 'пропали', sorted(old.keys() - new.keys()),
          'добавлены', sorted(new.keys() - old.keys()))
    for k in sorted(old.keys() & new.keys()):
        for field in old[k]:
            if old[k][field] != new[k][field]:
                print(k, field, old[k][field], '→', new[k][field])
