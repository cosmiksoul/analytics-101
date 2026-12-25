import numpy as np

x, r, y = np.loadtxt("roads.csv", skiprows=1,
                     delimiter=",", unpack=True)
for keep in (r >= 0, r == 1):
    base = (10 + 4*x[keep] + 6*r[keep]).mean()
    road = 4*(1 - x[keep].mean())
    rain = 6*(0 - r[keep].mean())
    print(base, road, rain, base + road + rain)
