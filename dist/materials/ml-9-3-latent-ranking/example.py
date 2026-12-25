import pandas as pd
import numpy as np

d = pd.read_csv("opens.csv", index_col="user")
m = d.to_numpy()
u, s, vt = np.linalg.svd(m, full_matrices=False)
users = u[:, :2] * s[:2]
items = vt[:2].T
scores = users @ items.T
print("max", round(abs(m-scores).max(), 8))
for i, name in enumerate(d.index):
    values = scores[i].round(8) + 0.0
    idx = np.argsort(-values, kind="stable")[:3]
    print(name, values, d.columns[idx].tolist())
