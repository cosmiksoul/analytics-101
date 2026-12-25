import csv
with open('month.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [(float(r['km']), int(r['hour']), int(r['rain'])) for r in rows]
y = [int(r['minutes']) for r in rows]
cut = 28 * 12
from statistics import mean, pstdev
from sklearn.tree import DecisionTreeRegressor as Tree
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import GradientBoostingRegressor as Boost
from sklearn.metrics import mean_absolute_error as mae
from random import Random
import itertools
from time import perf_counter

def model(kind,d,m):
    if kind=='линия': return LinearRegression()
    if kind=='дерево': return Tree(max_depth=d,min_samples_leaf=m,random_state=5)
    return Boost(n_estimators=60,max_depth=d,min_samples_leaf=m,random_state=5)

def score(item):
    t0=perf_counter()
    losses, counts=[],[]
    for end in (7*12,14*12,21*12):
        # Последние два дня истории доступны только для выбора длины бустинга.
        m=model(*item)
        if item[0]=='бустинг':
            split=end-24
            m.fit(X[:split],y[:split])
            a=[mae(y[split:end],p) for p in m.staged_predict(X[split:end])]
            counts.append(a.index(min(a))+1)
            m.set_params(n_estimators=counts[-1])
        m.fit(X[:end],y[:end])
        losses.append(mae(y[end:end+84],m.predict(X[end:end+84])))
    return ([round(x,3) for x in losses],round(mean(losses),3),
            round(pstdev(losses),3),counts, round((perf_counter()-t0)*1000,1))

grid=list(itertools.product([2,4,6],[1,4,8]))
random=Random(76).sample(list(itertools.product(range(1,8),range(1,12))),9)
if __name__=='__main__':
    for candidate in [('линия',0,0),('дерево',4,4)]:
        print(candidate,score(candidate))
    for group in (grid,random):
        for d,m in group:
            print(d,m,score(('бустинг',d,m)))
