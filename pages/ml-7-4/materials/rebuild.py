import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.manifold import TSNE
from sklearn.decomposition import PCA
from umap import UMAP
from threadpoolctl import threadpool_limits

data = np.loadtxt("orders.csv", skiprows=1, delimiter=",")
z = StandardScaler().fit_transform(data)
with threadpool_limits(limits=1):
    for seed in [11, 72]:
        models = {
            "pca": PCA(n_components=2),
            "tsne": TSNE(perplexity=5, random_state=seed,
                         init="random", max_iter=1500),
            "umap": UMAP(n_neighbors=5, min_dist=0.1,
                         random_state=seed, n_jobs=1, compatibility_layout=True),
        }
        for name, model in models.items():
            xy = model.fit_transform(z)
            np.savetxt(f"{name}{seed}.csv", xy, fmt="%.6f", delimiter=",")
