import csv, json, os, hashlib
from statistics import mean

def read(name):
    with open(name, encoding="utf-8") as f:
        return list(csv.DictReader(f))

def apply(model, meters):
    return round(model["base"] + meters*model["scale"]*model["rate"])

def save(d, version, model):
    path = d/(version+".json")
    text = json.dumps(model, sort_keys=True)
    if path.exists() and path.read_text() != text:
        raise ValueError("version conflict")
    if not path.exists():
        path.write_text(text)

def switch(d, version):
    assert (d/(version+".json")).is_file()
    tmp = d/"pending"
    tmp.write_text(version)
    os.replace(tmp,d/"active")

def setup(d):
    save(d,"v1",dict(base=17,scale=.001,rate=4))
    switch(d,"v1")

def current(d):
    return json.loads((d/((d/"active").read_text()+".json")).read_text())

def publish(d, name):
    train, trial = read(name), read("hold.csv")
    if ({r["zone"] for r in train} != {"east","west"}
            or any(not 0 <= float(r["km"]) <= 30 for r in train)):
        return "data"
    assert len({r["id"] for r in train+trial}) == len(train+trial)
    base = mean(int(r["min"])-4*float(r["km"]) for r in train)
    candidate = dict(base=base,scale=.01,rate=.4,source=hashlib.sha256(json.dumps(train).encode()).hexdigest())
    original = json.loads((d/"v1.json").read_text())
    def error(m, zone):
        return mean(abs(int(r["min"])-apply(m,1000*float(r["km"])))
                    for r in trial if zone is None or r["zone"] == zone)
    if (error(candidate,None) >= error(original,None) or
        any(error(candidate,z) > error(original,z)+1 for z in ("east","west"))):
        return "quality"
    save(d,"v2",candidate)
    switch(d,"v2")
    return "v2"
