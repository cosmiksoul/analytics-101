import pandas as pd
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import brier_score_loss

data = pd.read_csv("reliability.csv")
fit = data[data.period == "fit"]
test = data[data.period == "check"].copy()
cal = IsotonicRegression(out_of_bounds="clip")
cal.fit(fit.p, fit.late)
test["adjusted"] = cal.predict(test.p)
for p, group in test.groupby("p"):
    print(p, round(group.adjusted.mean(), 3), len(group), group.late.mean())
for key in ["p", "adjusted"]:
    score = brier_score_loss(test.late, test[key])
    print(key, round(score, 6), round(test[key].sum(), 2))
