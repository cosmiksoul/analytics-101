import numpy as np

s, y, a, b = np.loadtxt("shifts.csv", delimiter=",",
                        skiprows=1, unpack=True)
d = abs(y - a) - abs(y - b)
assert np.array_equal(s, np.repeat(np.arange(1, 9), 6))
shifts = d.reshape(8, 6).mean(axis=1)
for x in (d, shifts):
    rng = np.random.default_rng(42)
    trials = rng.choice(x, (20000, len(x))).mean(axis=1)
    print(len(x), x.mean(), np.quantile(trials, [0.025, 0.975]))
