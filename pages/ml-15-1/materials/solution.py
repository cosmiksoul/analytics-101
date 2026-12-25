from sample import split, read, inputs, attach, quality, rule

train, valid = split()
expected = {r["id"] for r in inputs("dev")
            if r["sent"] < "2026-03-08T00:00"}
print(sorted(expected - {r["id"] for r in train}))
print(len(attach(valid, "dev", "2026-03-11T00:00")))
print(quality(valid, lambda r:29), quality(valid,rule))
