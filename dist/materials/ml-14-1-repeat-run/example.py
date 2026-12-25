import json, platform
from pathlib import Path
from hashlib import sha256
from fit import read, train, predict

def stamp(name):
    return sha256(Path(name).read_bytes()).hexdigest()

runs = []
test = read("probe.csv")
for i, path in enumerate(["a.csv", "b.csv", "a.csv"], 1):
    base = train(read(path))
    pred = predict(test, base)
    mae = sum(abs(p-y) for p, (_, y) in zip(pred, test)) / len(test)
    runs.append(dict(id=i, data=stamp(path), probe=stamp("probe.csv"),
                     fit=stamp("fit.py"), program=stamp(__file__),
                     python=platform.python_version(), rate=4,
                     base=base, predictions=pred, mae=mae))
    print(i, stamp(path)[:8], pred, mae)
Path("runs.json").write_text(json.dumps(runs, indent=2), encoding="utf-8")
