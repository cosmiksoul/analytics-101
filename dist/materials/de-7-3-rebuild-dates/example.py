from collections import Counter

# (день создания, заказ, сумма, статус) в порядке событий
before = [(8,1082,2040,"paid"), (8,1017,2860,"paid"),
          (8,1068,4460,"paid"), (9,2010,700,"paid"),
          (10,2011,900,"paid")]
delta = [(8,1017,2860,"cancelled"), (9,2010,700,"cancelled")]

def calculate(events):
    last = {row[1]: row for row in events}
    totals = {}
    for day, _, amount, status in last.values():
        totals.setdefault(day, 0)
        if status == "paid":
            totals[day] += amount
    return totals

old = calculate(before)
full = calculate(before + delta)
touched = {r[0] for r in delta}

def update(base, days):
    subset = [r for r in before + delta if r[0] in days]
    return base | calculate(subset)

for name, days in [("new", {11}), ("window", {10, 11}), ("keys", touched)]:
    result = update(old, days)
    a, b = Counter(result.items()), Counter(full.items())
    print(name, result, "extra", sum((a-b).values()), "missing", sum((b-a).values()))
assert result == full == {8: 6500, 9: 0, 10: 900}
assert update(result, touched) == result
