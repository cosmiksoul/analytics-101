import csv
with open('pair.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [[int(r['km'])] for r in rows]
y = [int(r['train']) for r in rows]
check = [int(r['check']) for r in rows]
from statistics import mean
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_squared_error
p = [mean(y)]*len(y)
def squares(group):
    return sum((v - mean(group))**2 for v in group)

for step in range(2):
    r = [a-b for a,b in zip(y,p)]
    split = min(range(1, len(r)), key=lambda i:
                squares(r[:i]) + squares(r[i:]))
    left, right = mean(r[:split]),mean(r[split:])
    p = [v+0.5*(left if i<split else right) for i,v in enumerate(p)]
    print(p,round(mean_squared_error(check,p),3))
tree=DecisionTreeRegressor(max_depth=2,random_state=0).fit(X,y)
print(tree.predict(X).tolist(),round(mean_squared_error(check,tree.predict(X)),3))
