import torch
from shifts import batches, network, mae

loader, check = batches()
x, y = next(iter(loader))
net = network()
opt = torch.optim.Adam(net.parameters(), lr=.02)
for _ in range(500):
    opt.zero_grad()
    loss = torch.nn.functional.mse_loss(net(x), y)
    loss.backward()
    opt.step()
print(round(mae(net, (x, y)), 2), round(mae(net, check), 2))
