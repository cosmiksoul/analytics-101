import numpy as np
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

w, km, y = np.loadtxt("weeks.csv", delimiter=",", skiprows=1).T
x = km[:, None]
def model(d, reg):
    return make_pipeline(PolynomialFeatures(d, include_bias=False),
                         StandardScaler(), reg)
def mae(pred, mask):
    return np.mean(np.abs(y[mask] - pred))

for d, reg in [(1, LinearRegression()), (5, Ridge(0.1)),
               (5, Ridge(1)), (5, Ridge(10)),
               (5, Lasso(0.1, max_iter=50000, tol=1e-8))]:
    scores = []
    for week in [2, 3, 4]:
        tr, va = w < week, w == week
        fitted = model(d, reg).fit(x[tr], y[tr])
        scores.append(mae(fitted.predict(x[va]), va))
    print(type(reg).__name__, getattr(reg, "alpha", "-"),
          np.round(scores, 3), round(np.mean(scores), 4))
