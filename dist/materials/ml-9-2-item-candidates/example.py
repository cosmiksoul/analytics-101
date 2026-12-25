from csv import DictReader
from math import sqrt

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(DictReader(f))

catalog, history = read("catalog.csv"), read("baskets.csv")
tags = {r["item"]: set(r["tags"].split()) for r in catalog}
checks = {k: {r["receipt"] for r in history if k in r["items"].split()}
          for k in tags}
stock = {r["item"] for r in catalog if r["stock"] == "1"} - {"A"}
for vectors in [tags, checks]:
    u = vectors["A"]
    scores = {}
    for k in stock:
        v = vectors[k]
        if u & v:
            scores[k] = len(u & v) / sqrt(len(u)*len(v))
    print(sorted(scores, key=lambda k: (-scores[k], k))[:2])
