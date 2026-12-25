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
for scale in [1, 2]:
    x = (km - 3)*scale
    a, b = 21, 2/scale
    for _ in range(4):
        a, b = step(a, b, 0.5)
    print(scale, np.round([a, b*scale, loss(a+b*x)], 5))
print(round(loss(fit.predict(X)), 4))
