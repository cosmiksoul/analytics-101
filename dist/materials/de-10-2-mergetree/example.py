from itertools import groupby
from operator import itemgetter

orders = [(shop, d, 2 * ((shop - 1) * 4 + d) - offset)
          for shop in range(1, 5) for d in range(1, 5)
          for offset in (1, 0)]


def layout(key, accept):
    rows = sorted(orders, key=key)
    hits = [i for i, row in enumerate(rows) if accept(*row)]
    marks = sorted({i // 4 for i in hits})
    # У соседних номеров разность «номер минус позиция» одинакова.
    ranges = sum(1 for _ in groupby(enumerate(marks), lambda p: p[1] - p[0]))
    return len(hits), marks, ranges


queries = [
    ("Магазин 2, дни 1–2", lambda s, d, i: s == 2 and d <= 2),
    ("День 2", lambda s, d, i: d == 2),
    ("Магазин 2", lambda s, d, i: s == 2),
]
for name, test in queries:
    for key in [itemgetter(0, 1, 2), itemgetter(1, 0, 2)]:
        print(name, *layout(key, test))
assert layout(itemgetter(0, 1, 2), queries[0][1]) == (4, [2], 1)
assert layout(itemgetter(1, 0, 2), queries[0][1]) == (4, [0, 2], 2)
