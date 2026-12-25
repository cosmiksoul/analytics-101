from quality import examples, order, edits

for words in [False, True]:
    total = mistakes = matched = rows = 0
    for name, a, b, score in examples(words):
        s, d, i = edits(a, b)
        total += len(a)
        mistakes += s + d + i
        matched += order(a) == order(b)
        rows += 1
        print(name, s, d, i, order(a), order(b) or "—")
    print(mistakes, total, round(100 * mistakes / total, 2), matched, rows)
