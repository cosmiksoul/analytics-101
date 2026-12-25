import numpy as np
from sklearn.svm import SVC

data = np.loadtxt("traffic.csv", delimiter=",", skiprows=1)
X = data[:, :2]
y = (data[:, 2] > 40).astype(int)
names = np.array(list("ABCDEFG"))
new = [[3.2, 3], [1.5, 3]]
for kernel in ["linear", "rbf"]:
    model = SVC(kernel=kernel, C=10, gamma=1, tol=1e-6)
    model.fit(X, y)
    print(kernel, names[model.support_])
    print("Ошибок", sum(model.predict(X) != y))
    print("Классы", model.predict(new))
    print("Оценки", model.decision_function(new).round(3))
