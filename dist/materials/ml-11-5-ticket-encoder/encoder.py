import csv
import torch
from torch import nn
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction.text import TfidfVectorizer

def evaluate(extra=False):
    with open("tickets.csv", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    if extra:
        with open("fresh.csv", encoding="utf-8") as f:
            rows = rows[:12] + list(csv.DictReader(f))
    x = [r["text"].split() for r in rows]
    y = torch.tensor([float(r["label"]) for r in rows])
    out = {}
    vec = TfidfVectorizer().fit([r["text"] for r in rows[:12]])
    z = vec.transform([r["text"] for r in rows])
    base = LogisticRegression().fit(z[:12], y[:12].numpy())
    out["tfidf"] = base.predict(z[12:])

    # Учебная исходная таблица значений признаков.
    wait = "жду задержали опоздала опоздал не".split()
    hurt = "помята сколом разбит разбитым помят порвана разбитой".split()
    vocab = sorted(set(wait + hurt + sum(x[:12], [])))
    table = torch.tensor([[w in wait, w in hurt] for w in vocab] + [[0, 0]],
                         dtype=torch.float)
    ids = [[vocab.index(t) if t in vocab else len(vocab) for t in s] for s in x]
    matrix = torch.zeros(len(x), len(vocab)+1)
    for i, line in enumerate(ids):
        for j in line:
            matrix[i, j] += 1 / len(line)
    for freeze in [True, False]:
        torch.manual_seed(7)
        enc = nn.Parameter(table.clone(), requires_grad=not freeze)
        head = nn.Linear(2, 1)
        opt = torch.optim.Adam([enc, *head.parameters()], lr=.08)
        for _ in range(60):
            opt.zero_grad()
            logits = head(matrix[:12] @ enc).flatten()
            loss = nn.functional.binary_cross_entropy_with_logits(logits, y[:12])
            loss.backward()
            opt.step()
        with torch.no_grad():
            pred = head(matrix[12:] @ enc).flatten() >= 0
            out["fixed" if freeze else "tuned"] = pred.int().numpy()
    return out, y[12:].numpy()