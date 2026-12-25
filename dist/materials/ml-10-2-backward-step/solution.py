import csv
import torch

with open("trip.csv", encoding="utf-8") as f:
    x, y = map(float, next(csv.DictReader(f)).values())
def parameter(n):
    return torch.tensor(n, dtype=torch.float64, requires_grad=True)
w, b, v = map(parameter, [1, -3, 2])

for cut in (True, False):
    for p in (w, b, v):
        p.grad = None
    h = torch.relu(w * x + b)
    pred = 30 + v * (h.detach() if cut else h)
    error = (pred - y)**2
    error.backward()
    print(error.item(), [None if p.grad is None else p.grad.item()
                         for p in (w, b, v)])
