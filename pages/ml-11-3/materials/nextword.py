import torch
from torch import nn
from collections import Counter, defaultdict

def run():
    with open("phrases.txt", encoding="utf-8") as f:
        rows = [r.split() for r in f if r.strip()]
    words = sorted(set(sum(rows[:12], [])))
    ids = [[words.index(t) if t in words else len(words) for t in r[:-1]] for r in rows]
    targets = [words.index(r[-1]) if r[-1] in words else len(words) for r in rows]
    x = nn.functional.one_hot(torch.tensor(ids), len(words)+1).float()
    y = torch.tensor(targets)
    result = {}
    counts = defaultdict(Counter)
    for a, b in zip(ids[:12], targets[:12]):
        counts[tuple(a[-2:])][b] += 1
    result["триграммы"] = [words[counts[tuple(a[-2:])].most_common(1)[0][0]]
                             for a in ids[12:]]
    for layer in (nn.LSTM, nn.GRU):
        torch.manual_seed(5)
        net = layer(x.size(-1), 8, batch_first=True)
        head = nn.Linear(8, len(words))
        opt = torch.optim.Adam([*net.parameters(), *head.parameters()], lr=.04)
        for _ in range(80):
            opt.zero_grad()
            h, _ = net(x[:12])
            loss = nn.functional.cross_entropy(head(h[:, -1]), y[:12])
            loss.backward()
            opt.step()
        with torch.no_grad():
            h, _ = net(x[12:])
            pred = head(h[:, -1]).argmax(1)
            result[layer.__name__] = [words[i] for i in pred]
    return [r[-1] for r in rows[12:]], result, words