import pandas as pd
import numpy as np

d = pd.read_csv("weeks.csv")
for day, rows in d.groupby("day"):
    y = rows.sort_values("week")[["h16", "h17", "h18"]].to_numpy()
    for n in (1, 2):
        p = np.array([y[i-n:i].mean(axis=0) for i in (3, 4, 5)])
        mae = abs(y[3:] - p).mean(axis=0)
        miss = np.ceil(y[3:]/4) - np.ceil(p/4)
        print(day, n, mae.round(2),
              miss.clip(0).sum(), (-miss).clip(0).sum())
