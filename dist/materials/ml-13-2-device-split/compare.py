import csv
from sklearn.neighbors import KNeighborsClassifier

def compare(unit, dev="D"):
    with open("features.csv", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    def held(r):
        if unit == "device":
            return r["device"] == dev
        if unit == "clip":
            return r["clip"][-1] in ("3", "4")
        return r["segment"] == "3"

    train = [r for r in rows if not held(r)]
    check = [r for r in rows if held(r)]
    result = {}
    for pair in [("low", "high"), ("e1", "e2")]:
        def X(part):
            return [[float(r[k]) for k in pair] for r in part]
        model = KNeighborsClassifier(n_neighbors=1)
        model.fit(X(train), [int(r["noisy"]) for r in train])
        pred = model.predict(X(check))
        result[pair[0]] = [r["clip"] for r, p in zip(check, pred)
                          if int(r["noisy"]) != p]
    return len(check), result