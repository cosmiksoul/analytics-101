import csv
with open('month.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [(float(r['km']), int(r['hour']), int(r['rain'])) for r in rows]
y = [int(r['minutes']) for r in rows]
cut = 28 * 12
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from statistics import mean, pstdev
for k in (1, 2, 3):
    runs = []
    for seed in range(10):
        rf = RandomForestRegressor(n_estimators=32, max_features=k,
             min_samples_leaf=3, random_state=seed)
        rf.fit(X[:cut], y[:cut])
        runs.append([t.predict(X[cut:]) for t in rf.estimators_])
    for n in (1, 4, 8, 16, 32):
        pred = [sum(trees[:n]) / n for trees in runs]
        mae = mean(mean_absolute_error(y[cut:], p) for p in pred)
        spread = pstdev(float(p[0]) for p in pred)
        print(k,n,round(mae,2),round(spread,2),round(float(pred[0][0]),2))
