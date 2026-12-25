import csv
from collections import defaultdict
from fractions import Fraction

with open("lists.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

def fuse(weight):
    scores = defaultdict(Fraction)
    for method, w in [("words", weight), ("dense", 1)]:
        ids = dict.fromkeys(r["id"] for r in rows if r["method"] == method)
        for rank, key in enumerate(ids, 1):
            scores[key] += Fraction(w, 1 + rank)
    return sorted(scores, key=lambda k: (-scores[k], k)), scores

for weight in (1, 3):
    order, scores = fuse(weight)
    print(weight, [(k, round(float(scores[k]), 3)) for k in order])
