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
copies = fit(np.repeat(ids, np.where(y == 1, 9, 1)))
np.testing.assert_allclose(weighted, copies, atol=1e-6)
for p in [base, weighted, copies]:
    top = np.argsort(-p, kind="stable")[:10]
    print(sum(p >= 0.5), sum(v[p >= 0.5]), sum(v[top]))
