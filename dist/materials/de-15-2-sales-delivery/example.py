import sqlite3
from core import run, visible

full = sqlite3.connect(":memory:")
partial = sqlite3.connect(":memory:")
counts = []
for cut in ("09", "10", "10", "12"):
    a = run(full, cut)
    b = run(partial, cut, partial=True)
    assert visible(full) == visible(partial)
    counts.append((len(a), len(b)))
    print(cut, len(a), len(b), "итог", sum(row[3] for row in visible(full)))

assert counts == [(3, 3), (3, 2), (3, 0), (3, 1)]
full.close()
partial.close()
