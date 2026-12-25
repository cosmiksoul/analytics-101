import csv
with open('pair.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [[int(r['km'])] for r in rows]
y = [int(r['train']) for r in rows]
check = [int(r['check']) for r in rows]
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_squared_error
model = GradientBoostingRegressor(n_estimators=6, max_depth=1,
             learning_rate=0.5, random_state=0).fit(X, y)
for i, p in enumerate(model.staged_predict(X), 1):
    print(i, round(float(p[2]),3), round(mean_squared_error(check,p),3))
