import csv
import torch

with open("routes.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
x = torch.tensor([[float(r["km"]), float(r["jam"])] for r in rows])
w = torch.tensor([[1., 1.], [-1., -1.]])
b = torch.tensor([-3., 3.])
v = torch.tensor([[2., -4.]])
print(w.shape, v.shape)
u, shift = v @ w, v @ b + 30
print(u, shift)
direct = x @ u.T + shift
torch.testing.assert_close(direct, (x @ w.T + b) @ v.T + 30)
print(direct.flatten().tolist())
