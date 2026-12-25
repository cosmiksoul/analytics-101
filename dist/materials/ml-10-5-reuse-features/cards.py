import torch
from torch import nn
import csv

def data():
    with open("cards.csv", encoding="utf-8") as f:
        rows = [list(map(float, s.values())) for s in csv.DictReader(f)]
    t = torch.tensor(rows)
    return t[:, :4], t[:, 4:]

def start():
    torch.manual_seed(12)
    model = nn.Sequential(nn.Linear(4, 6), nn.ReLU(), nn.Linear(6, 3),
                          nn.ReLU(), nn.Linear(3, 1))
    x, y = data()
    fit(model, x[:16], y[:16], 120)
    model[4] = nn.Linear(3, 1)
    return model

def fit(model, x, y, steps):
    opt = torch.optim.Adam([p for p in model.parameters() if p.requires_grad], lr=.03)
    for _ in range(steps):
        opt.zero_grad()
        loss = nn.functional.binary_cross_entropy_with_logits(model(x), y)
        loss.backward()
        opt.step()
