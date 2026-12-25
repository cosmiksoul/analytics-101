import pandas as pd
import numpy as np

d = pd.read_csv("opens.csv", index_col="user")
samples = np.array([[3, 2, 1, 0, 1], [0, 1, 2, 3, 0]])
boris = pd.Series(np.array([1, 2]) @ samples, index=d.columns)
print(boris.tolist())
assert boris.equals(d.loc["Борис"])
for scores in [boris, d.sum()]:
    allowed = scores.drop("B")
    top = allowed.sort_values(ascending=False, kind="stable").head(3)
    print(top.to_dict())
