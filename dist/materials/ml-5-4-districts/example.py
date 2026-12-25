import csv
with open('month.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [(float(r['km']), int(r['hour']), int(r['rain'])) for r in rows]
y = [int(r['minutes']) for r in rows]
cut = 28 * 12
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error
native = [list(x)+[r['zone']] for x,r in zip(X,rows)]
model = CatBoostRegressor(depth=4, iterations=75, learning_rate=.1,
        has_time=True, one_hot_max_size=1, random_seed=5, thread_count=1,
        allow_writing_files=False, verbose=False)
model.fit(native[:cut], y[:cut], cat_features=[3])
pred = model.predict(native[cut:])
for name in ('Все', 'Порт'):
    ids = [i for i in range(len(pred))
           if name=='Все' or native[cut+i][3]==name]
    print(name,len(ids),round(mean_absolute_error(
        [y[cut+i] for i in ids], [pred[i] for i in ids]),2))
