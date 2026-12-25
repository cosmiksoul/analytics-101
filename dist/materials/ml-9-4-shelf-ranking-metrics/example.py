from csv import DictReader
from math import log2
from statistics import mean

with open("visits.csv", encoding="utf-8") as f:
    rows = list(DictReader(f))

def evaluate(key, k):
    seen, recall, ndcg = set(), [], []
    for row in rows:
        rec = row[key][:k]
        seen.update(rec)
        wanted = set(row["bought"])
        if not wanted:
            continue
        recall.append(len(set(rec) & wanted) / len(wanted))
        gain = sum(1/log2(i+2) for i, t in enumerate(rec) if t in wanted)
        ideal = sum(1/log2(i+2) for i in range(min(k, len(wanted))))
        ndcg.append(gain / ideal)
    return mean(recall), mean(ndcg), len(seen)/5

for key in ["popular", "personal"]:
    print(key, [round(x, 3) for x in evaluate(key, 3)])
