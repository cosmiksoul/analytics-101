import csv
import torch
from torch.nn.functional import scaled_dot_product_attention

with open("attention.csv", encoding="utf-8") as f:
    data = torch.tensor([list(map(float, r.values())) for r in csv.DictReader(f)])
q, k, v = data.split(1, dim=1)
for key, value in [(2, 6), (5, 9)]:
    k[2, 0], v[2, 0] = key, value
    for causal in (False, True):
        out = scaled_dot_product_attention(q[None], k[None], v[None],
                                           is_causal=causal, dropout_p=0.)
        print(key, causal, round(out[0, 1].item(), 3))
