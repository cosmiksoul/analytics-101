import numpy as np

k, t = np.loadtxt("today.csv", delimiter=",", skiprows=1, unpack=True)
top = np.argsort(-abs(t - (10 + 5*k)), kind="stable")[:3] + 1
rest = np.setdiff1d(np.arange(1, len(t)+1), top)
control = np.random.default_rng(53).choice(rest, 4, replace=False)
labels = dict(np.loadtxt("checked.csv", delimiter=",", skiprows=1, dtype=int))
for group in [top, control]:
    print(group, np.mean([labels[i] for i in group]))
print(len(t) - len(labels))
