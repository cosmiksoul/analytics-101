import numpy as np
from sklearn.ensemble import IsolationForest

past, today = [np.loadtxt(name, delimiter=",", skiprows=1)
               for name in ("past.csv", "today.csv")]
km, t = today.T
model = IsolationForest(n_estimators=100, random_state=42,
                        n_jobs=1).fit(past)
scores = [np.where(t > 50, t, -np.inf),
          abs(t - (10 + 5*km)), -model.score_samples(today)]
for s in scores:
    rank = np.argsort(-s, kind="stable")
    top = rank[np.isfinite(s[rank])][:3]
    print(top + 1, s[top].round(3))
