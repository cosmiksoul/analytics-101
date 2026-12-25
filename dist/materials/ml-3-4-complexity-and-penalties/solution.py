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

alphas = [0.1, 1, 10]
def validate(a):
    scores = []
    for i in [2, 3, 4]:
        tr, va = w < i, w == i
        m = model(5, Ridge(a)).fit(x[tr], y[tr])
        scores.append(mae(m.predict(x[va]), va))
    return np.mean(scores)

alpha = min(alphas, key=validate)
print("alpha", alpha)
tr, test = w < 5, w == 5
near = np.median(y[tr & (km < 3)])
far = np.median(y[tr & (km >= 3)])
pred = {
    "two": np.where(km[test] < 3, near, far),
    "line": model(1, LinearRegression()).fit(x[tr], y[tr]).predict(x[test]),
    "ridge": model(5, Ridge(alpha)).fit(x[tr], y[tr]).predict(x[test])
}
cols, header = [km[test], y[test]], ["km", "minutes"]
for key, p in pred.items():
    cols.extend([p, abs(y[test] - p)])
    header.extend([key, key + "_ae"])
    print(key, round(mae(p, test), 4))
np.savetxt("comparison.csv", np.column_stack(cols), delimiter=",",
           fmt="%.5f", header=",".join(header), comments="")
