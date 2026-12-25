from sample import split, rule, quality, zones

train, valid = split()
print("train", len(train), "validation", len(valid))
for name, fn in [("median", lambda r: 29), ("rule", rule)]:
    print(name, quality(valid, fn))
for zone, rows in zones(valid):
    print(zone, quality(rows, rule))
