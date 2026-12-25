import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

x = np.loadtxt("orders.csv", delimiter=",", skiprows=1)
z = StandardScaler().fit_transform(x)
print(PCA(2).fit(z).explained_variance_ratio_)

def near(data):
    d = np.linalg.norm(data[:, None] - data[None, :], axis=2)
    return np.argsort(d, axis=1)[:, 1:4] + 1

original = near(z)
for name in ["pca11", "tsne11", "tsne72", "umap11", "umap72"]:
    ids = near(np.loadtxt(name + ".csv", delimiter=","))
    common = [len(set(a) & set(b))/3 for a, b in zip(original, ids)]
    print(name, ids[12], round(np.mean(common), 3))
