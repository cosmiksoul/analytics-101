import numpy as np
from sklearn.linear_model import LinearRegression

km, y = np.loadtxt("five.csv", delimiter=",", skiprows=1).T
x = km.reshape(-1, 1)
model = LinearRegression().fit(x, y)
print(round(model.intercept_, 3), round(model.coef_[0], 3))
errors = y - model.predict(x)
print(errors.round(2))
print(round(sum(errors**2), 3))
print(model.predict([[2.9], [3.0]]).round(2))
