from itertools import chain

# Номер дня в марте, номер заказа, сумма, номер покупателя
rows = [(i * 28 // 8192 + 1, i + 1, 100 + i % 503, i % 700)
        for i in range(8192)]


def scan(data, fields, low=1, stop=29):
    groups = [data[i:i+2048] for i in range(0, len(data), 2048)]
    keep = [g for g in groups
            if max(d[0] for d in g) >= low and min(d[0] for d in g) < stop]
    hits = sum(low <= r[0] < stop for r in chain.from_iterable(keep))
    return len(keep), fields * sum(map(len, keep)), hits


mixed = sorted(rows, key=lambda r: r[1] % 4)
for label, result in [
    ("Весь файл", scan(rows, 4)),
    ("Два поля", scan(rows, 2)),
    ("Неделя по порядку", scan(rows, 2, 8, 15)),
    ("Неделя вразброс", scan(mixed, 2, 8, 15)),
]:
    print(label, *result)
assert scan(rows, 2, 8, 15) == (1, 4096, 2048)
assert scan(mixed, 2, 8, 15) == (4, 16384, 2048)
