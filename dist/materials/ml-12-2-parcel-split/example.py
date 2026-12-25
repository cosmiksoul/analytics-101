from boxes import data, train
import torch

groups = data()
for fixed in [False, True]:
    model = train(groups, fixed)
    for camera in ["A", "B"]:
        x, y = groups[camera]
        with torch.no_grad():
            seen = model(x).reshape(-1, 2).amax(1) >= 0
        bad = y[::2].bool()
        print(fixed, camera, int((seen & bad).sum()),
              int(bad.sum()), int((seen & ~bad).sum()))
