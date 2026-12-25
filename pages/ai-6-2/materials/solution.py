import csv
from math import hypot
from collections import defaultdict, Counter

index = defaultdict(set)
vectors = {}
with open("cards.csv", encoding="utf-8") as file:
    for r in csv.DictReader(file):
        vectors[r["id"]] = int(r["x"]), int(r["y"])
        for word in r["text"].lower().split():
            index[word].add(r["id"])

def search(text, x, y):
    counts = Counter(k for w in set(text.lower().split()) for k in index[w])
    cos = {k: (x*a + y*b) / (hypot(x, y)*hypot(a, b))
           for k, (a, b) in vectors.items()}
    for scores in (counts, cos):
        keys = sorted(scores, key=lambda k: (-scores[k], k))
        print([(k, round(scores[k], 3)) for k in keys if scores[k]])

search("груз исчез", 0, 1)
search("TK-9 большой", 1, 0)

# Для пропажи поиск по словам вернёт пустой список, векторный найдёт C. Для термоса у B два общих слова, но по направлению выше A. Так получаются два разных пропуска при одном и том же каталоге.
