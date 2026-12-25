import torch
from shifts import batches, network, mae

loader, check = batches()
net = network(.15)
opt = torch.optim.Adam(net.parameters(), lr=.01)
for epoch in range(100):
    net.train()
    for x, y in loader:
        opt.zero_grad()
        loss = torch.nn.functional.mse_loss(net(x), y)
        loss.backward()
        if epoch in (0, 99) and x[0, 1] == 0:
            print(epoch + 1, [round(l.weight.grad.norm().item(), 3)
                              for l in (net[0], net[3])])
        opt.step()
net.eval()
torch.save(net.state_dict(), "delivery.pt")
print(round(mae(net, check), 2))
