import numpy as np
from sklearn.svm import SVC

data = np.loadtxt("traffic.csv", delimiter=",", skiprows=1)
X = data[:, :2]
y = (data[:, 2] > 40).astype(int)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

for standard in [False, True]:
    for units in [1, 60]:
        factor = np.array([1, units])
        model = SVC(kernel="rbf", C=10, gamma=1, tol=1e-6)
        if standard:
            model = make_pipeline(StandardScaler(), model)
        model.fit(X * factor, y)
        new = np.array([[1, 1.1]]) * factor
        print(standard, units, model.predict(new),
              model.decision_function(new).round(3))
