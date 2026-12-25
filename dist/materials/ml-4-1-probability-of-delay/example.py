import numpy as np
from sklearn.linear_model import LogisticRegression

km, minutes = np.loadtxt("delay.csv", delimiter=",", skiprows=1).T
y = (minutes > 40).astype(int)
x = (km - 4)[:, None]
model = LogisticRegression(C=np.inf, tol=1e-10).fit(x, y)
late = list(model.classes_).index(1)
new = (np.array([2, 4, 5, 6]) - 4)[:, None]
p = model.predict_proba(new)
print("Классы", model.classes_)
print("Наклон", model.coef_[0].round(5))
print(p.round(4))
print("Риск", p[:, late].round(4))
