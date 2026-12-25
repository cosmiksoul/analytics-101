from statistics import mean
from search import model, score, X, y

depth, leaf = 2, 1
steps = score(("бустинг", depth, leaf))[3]
results = []
for end, n in zip((84, 168, 252), steps):
    line = model("линия", 0, 0).fit(X[:end], y[:end])
    boost = model("бустинг", depth, leaf).set_params(n_estimators=n)
    boost.fit(X[:end], y[:end])
    test = X[end:end+84]
    for row, fact, a, b in zip(test, y[end:end+84],
                               line.predict(test), boost.predict(test)):
        results.append((row[2], fact, float(a), float(b)))

for rain in (0, 1):
    part = [r for r in results if r[0] == rain]
    errors = [mean(abs(r[1]-r[j]) for r in part) for j in (2, 3)]
    print("Дождь", rain, "заказов", len(part), [round(e, 3) for e in errors])
print("Бустинг ближе", sum(abs(y-b) < abs(y-a) for _, y, a, b in results))
print("Одинаковые минуты", sum(round(a) == round(b) for _, _, a, b in results))
for j in (2, 3):
    err = mean(abs(r[1]-round(r[j])) for r in results)
    print("MAE после округления", round(err, 3))
