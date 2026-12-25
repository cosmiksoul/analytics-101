from boxes import data, train
import torch

groups = data()
from boxes import photo
import numpy as np
for fixed in (False, True):
    model = train(groups, fixed)
    for camera in ("A", "B"):
        frames = [photo(i, v, (i - 1) % 2, camera)
                  for i in range(17, 23) for v in [0, 1]]
        u = torch.tensor(np.asarray(frames), dtype=torch.float32)[:, None] / 255
        with torch.no_grad():
            pred = model(u).reshape(-1, 2).amax(1) >= 0
        print(fixed, camera, pred.int().tolist())
