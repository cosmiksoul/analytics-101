from nextword import run

truth, predictions, vocab = run()
print([t for t in truth if t not in vocab])
for name, pred in predictions.items():
    good = [a == b for a, b in zip(truth, pred)]
    seen = [ok for ok, t in zip(good, truth) if t in vocab]
    print(name, sum(good), len(good), sum(seen), len(seen))
