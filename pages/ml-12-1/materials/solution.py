import cv2
import numpy as np

image = cv2.imread("fold.ppm", cv2.IMREAD_COLOR)
print(image.shape, image.dtype, image[0, 0].tolist())
print(int(image.min()), int(image.max()))
g = image[:, :, 1].astype(np.float32)
k = np.array([[-1, 0, 1]] * 3, np.float32)
full = cv2.filter2D(g, -1, k, borderType=cv2.BORDER_CONSTANT)
print(full[1:-1, 1:-1])
print(float((g[:3, :3] * k).sum()))
for mode in (cv2.BORDER_CONSTANT, cv2.BORDER_REPLICATE):
    result = cv2.filter2D(g, -1, k, borderType=mode)[::2, ::2]
    print(result.shape, result[1, 1], result[1, 2])
    print(result)
