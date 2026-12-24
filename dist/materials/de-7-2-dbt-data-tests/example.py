from collections import Counter

base = [(1082,113,"paid",2040), (1017,103,"cancelled",2860),
        (1068,111,"paid",4460)]
customers = {113,103,111}
statuses = {"created","paid","cancelled"}

def checks(rows):
    ids = Counter(r[0] for r in rows if r[0] is not None)
    bad = {
        "not_null": any(None in r for r in rows),
        "unique": any(n > 1 for n in ids.values()),
        "relationships": any(r[1] not in customers for r in rows),
        "accepted_values": any(r[2] not in statuses for r in rows),
        "reconcile": (len(rows), sum(r[3] for r in rows if r[2]=="paid"))
                     != (3, 6500),
    }
    return [name for name, failed in bad.items() if failed]

assert checks(base) == []
for i, field, value, expected in [
    (2, 0, 1082, "unique"),
    (2, 1, 999, "relationships"),
    (1, 2, "canceled", "accepted_values"),
    (2, 3, 446, "reconcile"),
]:
    copy = [list(r) for r in base]
    copy[i][field] = value
    print(value, checks(copy))
    assert checks(copy) == [expected]
print("empty", checks([]))
assert checks([]) == ["reconcile"]
