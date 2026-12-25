from cards import start, data, fit
import torch

x, y = data()
for first in (4, 2, 0):
    m = start()
    for i, layer in enumerate(m):
        layer.requires_grad_(i >= first)
    count = sum(p.numel() for p in m.parameters() if p.requires_grad)
    fit(m, x[16:22], y[16:22], 80)
    with torch.no_grad():
        pred = m(x[22:]) >= 0
    misses = (pred != y[22:]).flatten().nonzero().flatten()
    print(count, (misses + 1).tolist())
    cost = 80 * (2 + (count + 9) // 10)
    bad = int(((y[22:] == 0) & pred).sum())
    denied = int(((y[22:] == 1) & ~pred).sum())
    print(cost, 5 * bad + denied, cost <= 400)
