import numpy as np
from sklearn.preprocessing import StandardScaler

x = np.loadtxt("orders.csv", delimiter=",", skiprows=1)
z = StandardScaler().fit_transform(x)
d = np.linalg.norm(z[:, None] - z[None, :], axis=2)
side = np.arange(len(z)) < 15
for k in (3, 5, 7):
    ids = np.argsort(d, axis=1)[:, 1:k+1]
    across = side[:, None] != side[ids]
    print(k, across.sum(), across.size)
