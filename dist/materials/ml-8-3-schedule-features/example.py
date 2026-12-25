import pandas as pd
from sklearn.linear_model import LinearRegression

d = pd.read_csv("features.csv")
train = d.t.between(6, 167)
test = d.t >= 172
for h in [1, 3]:
    x = pd.DataFrame({
        "day": d.hour.between(9, 23).astype(int),
        "peak": d.hour.between(15, 20).astype(int),
        "promo": d.plan,
        "avg": d.y.shift(h+1).rolling(3).mean(),
        "weather": d.forecast,
    })
    model = LinearRegression().fit(x[train], d.y[train])
    pred = model.predict(x[test])
    print(h, round((d.y[test] - pred).abs().mean(), 3))
