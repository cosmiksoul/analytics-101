import csv, json
from pathlib import Path
from statistics import mean
from sample import inputs, read

def load(path="line-01.json"):
    model = json.loads(Path(path).read_text(encoding="utf-8"))
    assert model["columns"] == ["km","rush","west"]
    assert model["version"] == "line-01" and model["km_unit"] == "km"
    assert model["round"] == "python-round"
    return model

def display(r, model, route_ms=70):
    def answer(value, src, why):
        return dict(id=r["id"], zone=r["zone"], sent=r["sent"],
                    requested=model["version"] if model else "rule-01",
                    minutes=value, source=src, reason=why, route_ms=route_ms)
    if route_ms>120 or r.get("km") is None:
        return answer(29,"median","no_route")
    x=r["km"]
    baseline=22 if x<3 else 38
    if not model:
        return answer(baseline,"rule-01","rollback")
    if r["zone"] not in model["zones"]:
        return answer(baseline,"rule-01","zone")
    if route_ms+20>120:
        return answer(baseline,"rule-01","timeout")
    vec=x, r["rush"], int(r["zone"]=="west")
    pred=round(model["base"]+sum(a*b for a,b in zip(vec,model["slope"],strict=True)))
    return answer(pred,model["version"],"ok")

def replay(model, outage=0):
    out=[]
    for i,r in enumerate(inputs("rollout")):
        if i<outage:
            r.pop("km")
        out.append(display(r,model,130 if i<outage else 70))
    return out

def write_log(rows, path="shown.csv"):
    with open(path,"w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

def audit(rows, until="2026-03-17T10:00"):
    labels=read("rollout_labels")
    assert len({r["id"] for r in rows})==len(rows)
    assert len({r["id"] for r in labels})==len(labels)
    known={r["id"]:int(r["actual"]) for r in labels if r["reported"]<until}
    errors=[known[r["id"]]-int(r["minutes"]) for r in rows if r["id"] in known]
    return (len(errors),len(rows),round(mean(map(abs,errors)),2) if errors else None,
            sum(e>15 for e in errors))
