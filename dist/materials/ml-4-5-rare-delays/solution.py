import numpy as np
from sklearn.linear_model import LogisticRegression

data = np.loadtxt("rare.csv", delimiter=",", skiprows=1)
tr, test = data[:200], data[200:]
x, y = tr[:, :2], tr[:, 2].astype(int)
u, v = test[:, :2], test[:, 2].astype(int)

def fit(rows, weight=None):
    model = LogisticRegression(class_weight=weight, C=np.inf, tol=1e-10)
    model.fit(x[rows], y[rows])
    return model.predict_proba(u)[:, list(model.classes_).index(1)]

ids = np.arange(len(y))
base = fit(ids)
weighted = fit(ids, {0: 1, 1: 9})
from sklearn.metrics import brier_score_loss

lists = []
for p in [base, weighted]:
    top = np.argsort(-p, kind="stable")[:12]
    lists.append(set((top + 1).tolist()))
    print(v[top].sum()/v.sum(), round(p.sum(), 2),
          round(brier_score_loss(v, p), 4))
print(sorted(lists[0] - lists[1]), sorted(lists[1] - lists[0]))
print("Без весов при 0,10", sum(base >= 0.1), v[base >= 0.1].sum())
