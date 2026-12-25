import pandas as pd
from sklearn.isotonic import IsotonicRegression
from sklearn.metrics import brier_score_loss

data = pd.read_csv("reliability.csv")
fit = data[data.period == "fit"]
test = data[data.period == "check"].copy()
cal = IsotonicRegression(out_of_bounds="clip")
cal.fit(fit.p, fit.late)
test["adjusted"] = cal.predict(test.p)
weight = 1 + (test.p == 0.8).astype(int)
print("Всего", weight.sum(), "опоздали", (test.late * weight).sum())
for key in ["p", "adjusted"]:
    value = brier_score_loss(test.late, test[key], sample_weight=weight)
    print(key, round((test[key]*weight).sum(), 2), round(value, 6))
