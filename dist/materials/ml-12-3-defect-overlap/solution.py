import csv
import torch
from torchvision.ops import box_iou

with open("masks.csv", encoding="utf-8") as f:
    data = torch.tensor([list(map(int, r.values())) for r in csv.DictReader(f)])
a, b = data.T.bool()
common = int((a & b).sum())
union = int((a | b).sum())
print(int(a.sum()), int(b.sum()), common, union, round(common / union, 3))

def rect(mask):
    y, x = mask.reshape(3, 3).nonzero(as_tuple=True)
    return torch.tensor([[x.min(), y.min(), x.max()+1, y.max()+1]]).float()

print(box_iou(rect(a), rect(b)).item())
