from csv import DictReader
from math import sqrt

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(DictReader(f))

rows, checks = read("catalog.csv"), read("baskets.csv")
tags = {r["item"]: set(r["tags"].split()) for r in rows}
sales = {k: {r["receipt"] for r in checks if k in r["items"].split()}
         for k in tags}
allowed = {r["item"] for r in rows if r["stock"] == "1"} - {"A"}
truth = set(read("next.csv")[0]["items"].split())
both = set()
for vec in [tags, sales]:
    a = vec["A"]
    score = {k: len(a & vec[k])/sqrt(len(a)*len(vec[k]))
             for k in allowed if a & vec[k]}
    top = sorted(score, key=lambda k: (-score[k], k))[:3]
    both.update(top)
    print(top, len(set(top) & truth)/len(truth))
print(sorted(both), len(both & truth)/len(truth))
