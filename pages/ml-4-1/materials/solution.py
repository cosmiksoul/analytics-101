import numpy as np
from sklearn.linear_model import LogisticRegression

km, minutes = np.loadtxt("delay.csv", delimiter=",", skiprows=1).T
y = (minutes > 40).astype(int)
x = (km - 4)[:, None]
model = LogisticRegression(C=np.inf, tol=1e-10).fit(x, y)
late = list(model.classes_).index(1)
from math import exp, log

z = model.intercept_[0] + model.coef_[0, 0]*(3 - 4)
p = 1 / (1 + exp(-z))
np.testing.assert_allclose(p, model.predict_proba([[-1]])[0, late])
print(round(p, 4))
for t in [40, 41]:
    print(t, round(-log(p if t > 40 else 1-p), 4))
