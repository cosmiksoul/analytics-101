import numpy as np
from torch import nn
import torch
import csv
import cv2

def photo(i, view, bad, camera):
    # Красим небольшой участок картона одним серым тоном.
    base = 175 + (i*13) % 35
    x = np.full((16,16), base, dtype=np.uint8)
    x[2:4, 3:11] = 235
    col = 4+(i*3+view)%7
    if bad:
        x[5:13, col:col+2] = 35
    if camera == "B":
        x = cv2.GaussianBlur(x, (5,5), 1.4)
    return x

def data():
    with open("parcels.csv", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    out = {}
    for part in ["train","A","B"]:
        pixels, y = [], []
        for r in rows:
            if r["part"] == part:
                for v in [0,1]:
                    pixels.append(photo(int(r["id"]), v, int(r["bad"]), part))
                    y.append(int(r["bad"]))
        x = torch.tensor(np.array(pixels), dtype=torch.float32)[:, None] / 255
        out[part] = x, torch.tensor(y, dtype=torch.float32)
    return out

def train(data, fixed, seed=3):
    torch.manual_seed(seed)
    torch.set_num_threads(1)
    model = nn.Sequential(nn.Conv2d(1,2,3),nn.ReLU(),
                          nn.AdaptiveMaxPool2d(1),nn.Flatten(),nn.Linear(2,1))
    x, y = data["train"]
    def fit(u,v):
        opt = torch.optim.Adam(model.parameters(),lr=.04)
        for _ in range(120):
            opt.zero_grad()
            score = model(u).flatten()
            loss = nn.functional.binary_cross_entropy_with_logits(score, v)
            loss.backward()
            opt.step()

    if fixed:
        # Набор для предварительного обучения. Другие номера и размытие.
        source = [photo(i, 0, i % 2, "B") for i in range(101,133)]
        u = torch.tensor(np.array(source), dtype=torch.float32)[:, None] / 255
        fit(u, torch.tensor([i % 2 for i in range(101,133)], dtype=torch.float32))
        model[0].requires_grad_(False)
        model[4] = nn.Linear(2,1)
    fit(x,y)
    return model.eval()