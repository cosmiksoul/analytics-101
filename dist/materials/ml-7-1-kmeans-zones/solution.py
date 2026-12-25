import numpy as np
from sklearn.cluster import KMeans

p = np.loadtxt("hubs.csv", delimiter=",", skiprows=1)
for pair in ([0, 1], [0, 2]):
    model = KMeans(n_clusters=2, init=p[pair], n_init=1,
                   max_iter=2, random_state=42).fit(p)
    print(model.labels_, model.cluster_centers_, model.inertia_, sep="\n")
