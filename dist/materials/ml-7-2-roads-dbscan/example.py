import numpy as np
from sklearn.cluster import DBSCAN
from scipy.cluster.hierarchy import linkage, fcluster

x = np.loadtxt("streets.csv", delimiter=",", skiprows=1)
m = DBSCAN(eps=2, min_samples=4).fit(x)
print(m.labels_)
print(m.core_sample_indices_)
z = linkage(x, method="single")
print(fcluster(z, t=2, criterion="distance"))
