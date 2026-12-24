from collections import Counter

rows = [(i % 2, i % 4 + 1, 10 * (i + 1)) for i in range(12)]


def process(parts, by_day=False):
    partials = []
    for start in range(0, 12, 12 // parts):
        local = Counter()
        for shop, day, value in rows[start:start + 12 // parts]:
            if day <= 3:
                key = (shop, day) if by_day else shop
                local[key] += value
        partials.append(local)
    final = Counter()
    for group in partials:
        final.update(group)
    return sum(len(p) for p in partials), dict(sorted(final.items()))


for count, daily in [(3, False), (3, True), (6, False)]:
    print(count, "по дням" if daily else "за период", *process(count, daily))
assert process(3) == (6, {0: 360, 1: 180})
assert process(3, True) == (9, {(0, 1): 150, (0, 3): 210, (1, 2): 180})
