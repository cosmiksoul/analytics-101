import numpy as np
from sklearn.linear_model import LinearRegression

km, y = np.loadtxt("steps.csv", delimiter=",", skiprows=1).T
x = km - 3
def loss(pred):
    return np.mean((pred - y)**2) / 2

def step(a, b, eta):
    e = a + b*x - y
    return a - eta*e.mean(), b - eta*(e*x).mean()

X = x[:, None]
fit = LinearRegression().fit(X, y)
a, b = 21, 2
for i in range(1, 9):
    a, b = step(a, b, 0.25)
    if i in (1, 2, 4, 8):
        print(i, np.round([a, b, loss(a+b*x)], 4))
print("Минимум", round(loss(fit.predict(X)), 4))
