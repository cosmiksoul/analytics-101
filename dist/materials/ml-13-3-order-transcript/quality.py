import csv
import re

def tokens(text, words=False, zeros=False):
    s = text.lower()
    if words:
        s = re.sub(r"\bсто двадцать три\b", "123", s)
    fields = s.split()
    if zeros:
        fields = [str(int(w)) if w.isdigit() else w for w in fields]
    return fields

def order(fields):
    if "заказ" in fields:
        k = fields.index("заказ") + 1
        if k < len(fields) and fields[k].isdigit():
            return fields[k]
    return ""

def edits(a, b):
    # Элемент хранит общую цену и числа замен, удалений и вставок.
    prev = [(j, 0, 0, j) for j in range(len(b) + 1)]
    for i, t in enumerate(a, 1):
        row = [(i, 0, i, 0)]
        for j, u in enumerate(b, 1):
            if t == u:
                row.append(prev[j-1])
                continue
            candidates = []
            for cost, op in [(prev[j-1], 1), (prev[j], 2), (row[-1], 3)]:
                proposal = list(cost)
                proposal[0] += 1
                proposal[op] += 1
                candidates.append(tuple(proposal))
            row.append(min(candidates, key=lambda x: x[0]))
        prev = row
    return prev[-1][1:]

def examples(words=False, zeros=False):
    with open("orders.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            a = tokens(r["reference"], words, zeros)
            b = tokens(r["hypothesis"], words, zeros)
            yield r["key"], a, b, float(r["confidence"])
