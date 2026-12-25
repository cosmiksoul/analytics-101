from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sample import rule
import json
from pathlib import Path

def features(r):
    return [r["km"], r["rush"], int(r["zone"]=="west")]

def compare(train):
    x = [features(r) for r in train]
    y = [r["actual"] for r in train]
    lin = LinearRegression().fit(x,y)
    tree = DecisionTreeRegressor(max_depth=3, min_samples_leaf=8,
                                  random_state=42).fit(x,y)
    spec = {"version":"line-01", "km_unit":"km", "zones":["east","west"],
            "columns":["km","rush","west"],
            "slope":lin.coef_.round(10).tolist(),
            "base":round(float(lin.intercept_),10),
            "round":"python-round", "cutoff":"2026-03-08T00:00"}
    def wrap(m):
        return lambda r:round(float(m.predict([features(r)])[0]))
    return {"rule":rule, "line":wrap(lin), "tree":wrap(tree)}, spec

def portable(spec):
    assert spec["columns"]==["km","rush","west"] and spec["km_unit"]=="km"
    assert spec["round"]=="python-round"
    def predict(row):
        if row["zone"] not in spec["zones"]:
            raise ValueError("unknown zone")
        return round(spec["base"]+sum(x*w for x,w in zip(
            features(row),spec["slope"],strict=True)))
    return predict

def write_candidate(path, spec):
    text=json.dumps(spec, indent=2)+"\n"
    if path.exists() and path.read_text(encoding="utf-8") != text:
        raise ValueError("candidate already frozen")
    if not path.exists():
        path.write_text(text,encoding="utf-8")
