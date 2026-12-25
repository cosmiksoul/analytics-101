import csv
from math import ceil

def queue(batch, duration, count=200, gap=4):
    ready = 0
    elapsed = []
    for i in range(0, count, batch):
        arrivals = [j*gap for j in range(i, min(i+batch, count))]
        ready = max(ready, arrivals[-1]) + duration
        elapsed.extend(ready-t for t in arrivals)
    return sorted(elapsed)[ceil(.95*count)-1], ready

def plans():
    with open("measure.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            b, ms = int(r["batch"]), int(r["ms"])
            p95, total = queue(b, ms)
            yield (r["mode"], b, p95, float(r["mae"]), float(r["rare"]),
                   int(r["memory"]), ceil(total/100)*float(r["price"]))
