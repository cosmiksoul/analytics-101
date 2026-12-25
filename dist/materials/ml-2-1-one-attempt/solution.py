import pandas as pd

i = pd.read_csv("issues.csv")
e = pd.read_csv("events.csv")
e.loc[len(e)] = [503, 1, "delivered", 615]
key = ["order", "attempt"]
ends = e[e.state.isin(["delivered", "cancelled"])]
t = i.merge(ends, how="left", on=key, validate="one_to_one")
assert len(t) == len(i)
m = (t.end - t.start).where(t.state == "delivered")
print(len(t), m.count(), m.mean())
print(t.loc[m.isna(), key].to_string(index=False))
print("Ждём исхода", t.state.isna().sum())
