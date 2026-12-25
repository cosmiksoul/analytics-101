from itertools import permutations
import numpy as np

x, r, y = np.loadtxt("roads.csv", skiprows=1,
                     delimiter=",", unpack=True)
def predict(a, b, w):
    return 10 + 2*a + 2*b + 6*w

errors = []
for ix in permutations(range(len(x))):
    z = x[list(ix)]
    w = r[list(ix)]
    preds = [predict(z, x, r), predict(z, z, r), predict(x, x, w)]
    errors.append([abs(p - y).mean() for p in preds])
print(np.mean(errors, axis=0))
