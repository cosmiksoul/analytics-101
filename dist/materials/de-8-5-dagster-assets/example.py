good = {7: [300, 200], 8: [2040, 0, 4460], 9: [700]}
bad = {**good, 8: [2040, 0, 446]}
expected = {7: 500, 8: 6500, 9: 700}

def daily(parts):
    assert all(type(v) is int and v >= 0 for v in parts)
    return sum(parts)

def totals(source):
    return {day: daily(parts) for day, parts in source.items()}

def rolling(days):
    return {d: days[d-1] + days[d] for d in days if d-1 in days}

before = totals(bad)
after = totals(good)
print("form ok", before[8], "matches", before[8] == expected[8])
assert after == expected
for label, a, b in [("daily", before, after),
                    ("two days", rolling(before), rolling(after))]:
    changes = [(d, a[d], b[d]) for d in a if a[d] != b[d]]
    print(label, changes)
    assert len(changes) == (1 if label == "daily" else 2)
