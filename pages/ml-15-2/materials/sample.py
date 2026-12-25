import csv
from statistics import mean

def read(name):
    with open(name+".csv",encoding="utf-8") as f:
        return list(csv.DictReader(f))

def inputs(name):
    rows = read(name)
    assert len({r["id"] for r in rows}) == len(rows)
    for r in rows:
        r.update(km=float(r["km"]), rush=int(r["rush"]))
        assert 0 <= r["km"] <= 30 and r["rush"] in (0, 1)
    return rows

def attach(rows, name, cutoff):
    labels = read(name+"_labels")
    assert len({r["id"] for r in labels}) == len(labels)
    known = {r["id"]:r for r in labels if r["reported"] < cutoff}
    return [dict(r, actual=int(known[r["id"]]["actual"]))
            for r in rows if r["id"] in known]

def split():
    dev = inputs("dev")
    train = attach([r for r in dev if r["sent"]<"2026-03-08T00:00"],
                   "dev", "2026-03-08T00:00")
    valid = attach([r for r in dev if r["sent"]>="2026-03-08T00:00"],
                   "dev", "2026-03-11T10:00")
    assert (len(train),len(valid)) == (166,72)
    assert max(r["sent"] for r in train)<min(r["sent"] for r in valid)
    return train,valid

def rule(r):
    return 22 if r["km"] < 3 else 38

def quality(rows, predict):
    pairs = [(r["actual"], predict({k:v for k,v in r.items() if k != "actual"}))
             for r in rows]
    return (len(rows), round(mean(abs(y-p) for y,p in pairs),2),
            sum(y-p>15 for y,p in pairs))

def zones(rows):
    for zone in sorted({r["zone"] for r in rows}):
        yield zone, [r for r in rows if r["zone"]==zone]
