import numpy as np

p = np.loadtxt("hubs.csv", delimiter=",", skiprows=1)
centers = p[[0, 2]]
for step in range(2):
    dist2 = ((p[:, None] - centers)**2).sum(axis=2)
    zone = dist2.argmin(axis=1)
    centers = np.array([p[zone == k].mean(axis=0) for k in range(2)])
    cost = ((p - centers[zone])**2).sum()
    print(step+1, zone, centers.round(2), round(cost, 2), sep="\n")
