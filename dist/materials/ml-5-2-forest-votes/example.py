import csv
with open('month.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [(float(r['km']), int(r['hour']), int(r['rain'])) for r in rows]
y = [int(r['minutes']) for r in rows]
cut = 28 * 12
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
tree = DecisionTreeRegressor(min_samples_leaf=3, random_state=0)
forest = RandomForestRegressor(n_estimators=32, min_samples_leaf=3,
                               max_features=2, random_state=0)
for model in (tree, forest):
    model.fit(X[:cut], y[:cut])
    a = model.predict(X[cut:])
    print(round(float(a[0]),2),round(mean_absolute_error(y[cut:], a),2))
print(X[cut], y[cut])
