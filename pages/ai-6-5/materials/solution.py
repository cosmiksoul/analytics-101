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

with open("preferences.csv", encoding="utf-8") as file:
    pairs = list(csv.DictReader(file))
for weight, budget, drop in [(1, 48, False), (3, 48, False), (3, 1000, True)]:
    ids = [k for k in fuse(weight)[0] if not drop or k != "D"]
    while 12 * len(ids) * (len(ids)-1) // 2 > budget:
        ids.pop()
    wins = [p["winner"] for p in pairs
            if p["winner"] in ids and p["loser"] in ids]
    print(ids, max(ids, key=wins.count), len(wins)*12)

# В 48 мс помещаются три карточки за 36 мс. Четыре потребовали бы 72 мс. При весе 1 из C, A и B побеждает B, при весе 3 из A, C и D побеждает D. Если D вовсе исчезла из результатов, при сравнении оставшихся четырёх победит B. Ответа по PR-7 у неё нет.
