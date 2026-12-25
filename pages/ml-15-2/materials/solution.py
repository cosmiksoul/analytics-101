from pathlib import Path
from tempfile import TemporaryDirectory
from sample import read, split
from models import compare, write_candidate
from check import check

for name in ("rule", "line", "tree"):
    ms = sorted(int(r[name]) for r in read("timing"))
    print(name, ms[18], max(ms))
train, valid = split()
with TemporaryDirectory() as d:
    path = Path(d)/"candidate.json"
    write_candidate(path, compare(train)[1])
    check(path)
