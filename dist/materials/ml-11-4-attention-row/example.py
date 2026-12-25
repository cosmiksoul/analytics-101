import csv
import torch
from torch.nn.functional import scaled_dot_product_attention

with open("attention.csv", encoding="utf-8") as f:
    data = torch.tensor([list(map(float, r.values())) for r in csv.DictReader(f)])
q, k, v = data.split(1, dim=1)
for causal in (False, True):
    scores = q @ k.T
    if causal:
        above = torch.ones_like(scores, dtype=torch.bool).triu(1)
        scores = scores.masked_fill(above, -torch.inf)
    weights = scores.softmax(dim=-1)
    manual = weights @ v
    out = scaled_dot_product_attention(q[None], k[None], v[None],
                                       is_causal=causal, dropout_p=0.)
    torch.testing.assert_close(manual, out[0])
    print(weights[1], round(manual[1].item(), 3))
