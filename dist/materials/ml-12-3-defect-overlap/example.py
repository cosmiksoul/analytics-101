import csv
import torch
from torchvision.ops import box_iou, nms

with open("boxes.csv", encoding="utf-8") as f:
    data = torch.tensor([list(map(float, r.values())) for r in csv.DictReader(f)])
boxes, scores = data[:, :4], data[:, 4]
print(box_iou(boxes, boxes))
for threshold in (.4, .5):
    print(threshold, nms(boxes, scores, threshold).tolist())
