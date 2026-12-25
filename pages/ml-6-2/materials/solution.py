import numpy as np

s, y, a, b = np.loadtxt("shifts.csv", delimiter=",",
                        skiprows=1, unpack=True)
d = abs(y - a) - abs(y - b)
x = np.r_[[d[s == i].mean() for i in np.unique(s)], -4, -4]
trials = np.random.default_rng(42).choice(x, (20000, len(x)))
print(x.mean(), np.quantile(trials.mean(axis=1), [.025, .975]))
