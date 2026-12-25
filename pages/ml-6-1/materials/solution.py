import pandas as pd

d = pd.read_csv("areas.csv")
d["err"] = (d.actual - d.new).abs()
d["large"] = d.err >= 7
print(d.groupby(["area", "hour"]).agg(
    n=("err", "size"), mae=("err", "mean"), rate=("large", "mean")).reset_index().to_string(index=False))
pred = d.new.where(d.area == "Центр", d.old)
err = (d.actual - pred).abs()
print(round(err.mean(), 2), round((err >= 7).mean(), 3))
