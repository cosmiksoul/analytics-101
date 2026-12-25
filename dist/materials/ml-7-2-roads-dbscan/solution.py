import numpy as np
from sklearn.cluster import DBSCAN
from scipy.cluster.hierarchy import linkage, fcluster

x = np.loadtxt("streets.csv", delimiter=",", skiprows=1)
order = np.r_[5:10, 0:5, 10:12]
m = DBSCAN(eps=2, min_samples=4)
print(m.fit_predict(x[order])[np.argsort(order)])
y = x * [1, 1.5]
print(m.fit_predict(y))
print(fcluster(linkage(y, "single"), 2, "distance"))
