import torch
from shifts import batches, network, mae

loader, check = batches()
for method, rate in [(torch.optim.SGD, .05), (torch.optim.Adam, .01)]:
    net = network()
    opt = method(net.parameters(), lr=rate)
    for epoch in range(1, 101):
        net.train()
        for x, y in loader:
            opt.zero_grad()
            loss = torch.nn.functional.mse_loss(net(x), y)
            loss.backward()
            opt.step()
        if epoch in (1, 10, 100):
            print(method.__name__, epoch, round(mae(net, check), 2))
