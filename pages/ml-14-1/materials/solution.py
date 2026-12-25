from fit import read, train, predict
test = read("probe.csv")
for k in (4, 5):
    base = train(read("a.csv"), k)
    pred = predict(test, base, k)
    mae = sum(abs(p-y) for p, (_, y) in zip(pred, test)) / len(test)
    error = max(abs(a-b) for a,b in zip(pred, [23,31], strict=True))
    print(k, pred, mae, error <= .01)
