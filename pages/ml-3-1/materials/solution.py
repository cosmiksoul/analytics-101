import numpy as np
from sklearn.linear_model import LinearRegression

km, y = np.loadtxt("five.csv", delimiter=",", skiprows=1).T
x = km.reshape(-1, 1)
model = LinearRegression().fit(x, y)
metres = x * 1000
second = LinearRegression().fit(metres, y)
np.testing.assert_allclose(model.predict(x), second.predict(metres))
print(round(second.intercept_, 3), round(second.coef_[0], 5))
print(second.predict([[2900]]).round(2))
