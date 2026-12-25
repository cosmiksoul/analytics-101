import csv
import torch

with open("routes.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
x = torch.tensor([[float(r["km"]), float(r["jam"])] for r in rows])
w = torch.tensor([[1., 1.], [-1., -1.]])
b = torch.tensor([-3., 3.])
v = torch.tensor([[2., -4.]])
z = x @ w.T + b
print(z)
hidden = torch.relu(z)
print(hidden)
print((hidden @ v.T + 30).flatten().tolist())
