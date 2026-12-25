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
from pathlib import Path
if not Path("delivery.pt").exists():
    torch.save(net.state_dict(), "delivery.pt")
print(round(mae(net, check), 2))
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error

loaded = network(.15)
loaded.load_state_dict(torch.load("delivery.pt", weights_only=True))
loaded.eval()
a, b = check
with torch.no_grad():
    torch.testing.assert_close(net(a), loaded(a))
    print((loaded(a) * 10 + 30).round(decimals=2))
u, v = loader.dataset.tensors
tree = DecisionTreeRegressor(random_state=7)
tree.fit(u.numpy(), v.ravel().numpy())
pred = tree.predict(a.numpy())
print(round(10 * mean_absolute_error(b.numpy().ravel(), pred), 2))
miss = (10 * (loaded(a).detach() - b)).abs().flatten()
print(miss.argmax().item()+1, round(miss.max().item(), 2))
