import csv
import torch

with open("trip.csv", encoding="utf-8") as f:
    x, y = map(float, next(csv.DictReader(f)).values())
def parameter(n):
    return torch.tensor(n, dtype=torch.float64, requires_grad=True)
w, b, v = map(parameter, [1, -3, 2])

def loss(weight):
    pred = 30 + v * torch.relu(weight * x + b)
    return (pred - y)**2

loss(w).backward()
print([p.grad.item() for p in (w, b, v)])
h = 0.01
with torch.no_grad():
    diff = (loss(w + h) - loss(w - h)) / (2 * h)
print(round(diff.item(), 5))
