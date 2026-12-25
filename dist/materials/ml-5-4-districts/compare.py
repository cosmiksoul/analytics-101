import csv
with open('month.csv', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
X = [(float(r['km']), int(r['hour']), int(r['rain'])) for r in rows]
y = [int(r['minutes']) for r in rows]
cut = 28 * 12
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.preprocessing import OneHotEncoder
Z = [[r['zone']] for r in rows]
encoder = OneHotEncoder(handle_unknown='ignore', sparse_output=False)
encoder.fit(Z[:cut])
one = [list(x)+list(z) for x,z in zip(X,encoder.transform(Z))]
native = [list(x)+z for x,z in zip(X,Z)]
for features, cats in [(one, []), (native, [3])]:
    model = CatBoostRegressor(depth=4, iterations=75, learning_rate=.1,
        has_time=True, one_hot_max_size=1, random_seed=5, thread_count=1,
        allow_writing_files=False, verbose=False)
    model.fit(features[:cut], y[:cut], cat_features=cats)
    pred = model.predict(features[cut:])
    for name in ('Все', 'Порт'):
        mask = [i for i in range(len(pred)) if name=='Все' or Z[cut+i][0]==name]
        print(name,len(mask),round(mean_absolute_error(
            [y[cut+i] for i in mask], [pred[i] for i in mask]),2))
