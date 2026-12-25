import pandas as pd
from sklearn.linear_model import LinearRegression

d = pd.read_csv("features.csv")
fit, check = d.t.between(6, 167), d.t >= 172
x = pd.DataFrame({"day": (d.hour >= 9).astype(int),
                  "peak": d.hour.between(15, 20).astype(int),
                  "promo": d.plan,
                  "avg": d.y.shift(3).rolling(3).mean()})
for col in [None, "forecast", "rain"]:
    xx = x if col is None else x.assign(weather=d[col])
    model = LinearRegression().fit(xx[fit], d.y[fit])
    error = d.y[check] - model.predict(xx[check])
    print(col, round(error.abs().mean(), 3))
