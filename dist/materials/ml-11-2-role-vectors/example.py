import csv
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

with open("roles.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
unit = np.eye(2)
left = unit[[int(r["left"]) for r in rows]]
right = unit[[int(r["right"]) for r in rows]]
ref = [[3, 1], [1, 3]]
for weight in (1, 3):
    x = weight * left + right
    print(weight, cosine_similarity(x, ref).round(3))
