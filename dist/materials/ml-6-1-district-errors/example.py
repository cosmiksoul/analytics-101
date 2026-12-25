import pandas as pd

d = pd.read_csv("areas.csv")
for name in ["old", "new"]:
    d["err"] = (d.actual - d[name]).abs()
    d["big"] = d.err >= 10
    g = d.groupby("area")
    report = g.agg(n=("err", "size"), mae=("err", "mean"),
                   large=("big", "mean"))
    report["share_min"] = g.err.sum() / len(d)
    print(name, report.round(3).reset_index().to_string(index=False), sep="\n")
    print(round(d.err.mean(), 3))
