import csv
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

def batches():
    with open("shifts.csv", encoding="utf-8") as f:
        rows = [list(map(float, r.values())) for r in csv.DictReader(f)]
    data = torch.tensor(rows)
    x = data[:, :2] / torch.tensor([5, 1])
    y = (data[:, 2:] - 30) / 10
    train = TensorDataset(x[:12], y[:12])
    return DataLoader(train, batch_size=6), (x[12:], y[12:])

def network(p=0):
    torch.manual_seed(7)
    return nn.Sequential(nn.Linear(2, 8), nn.ReLU(), nn.Dropout(p), nn.Linear(8, 1))

@torch.no_grad()
def mae(net, pair):
    net.eval()
    x, y = pair
    return (10 * (net(x) - y).abs().mean()).item()
