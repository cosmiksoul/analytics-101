import pandas as pd
import numpy as np

d = pd.read_csv("weeks.csv")
sat = d[d.day == "Sat"].sort_values("week")
y = sat[["h16", "h17", "h18"]].to_numpy()
p = np.array([y[i-2:i].mean(0) for i in (3, 4, 5)])
for reserve in (0, 1):
    m = np.ceil(y[3:]/4) - np.ceil(p/4) - reserve
    cost = 4*m.clip(0).sum() + (-m).clip(0).sum()
    future = y[-2:].mean(0)
    staff = np.ceil(future/4) + reserve
    print(cost, future, staff)
