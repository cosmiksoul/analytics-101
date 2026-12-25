import csv
with open('shift.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
x = [[float(r['km'])] for r in rows]
y = [int(r['minutes']) for r in rows]
from sklearn.tree import DecisionTreeRegressor
tree = DecisionTreeRegressor(max_depth=1, criterion='squared_error',
                             random_state=5).fit(x, y)
print(tree.tree_.threshold[0])
print(tree.predict([[3.5], [3.51]]).tolist())
print(sum((a-b)**2 for a, b in zip(y, tree.predict(x))))
