# edge-preserving denoise + gentle crisping + light grade toward the reference palette
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src)
d = cv2.fastNlMeansDenoisingColored(im, None, 5, 5, 7, 21)
d = cv2.bilateralFilter(d, 7, 22, 5)
blur = cv2.GaussianBlur(d, (0, 0), 2.2)
d = cv2.addWeighted(d, 1.35, blur, -0.35, 0)          # unsharp: crisper fold lines
hsv = cv2.cvtColor(d, cv2.COLOR_BGR2HSV).astype(np.float32)
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
orange = (h > 5) & (h < 22) & (s > 90)
s[orange] = np.minimum(s[orange] * 1.06, 255)          # deeper terracotta (reference)
v[orange] *= 0.9
blue = (h > 100) & (h < 130) & (s > 35)
v[blue] *= 0.88                                       # slate blue a touch darker
cream = (s < 60) & (v > 150)
s[cream] = np.minimum(s[cream] * 1.1 + 4, 255)          # warmer paper whites
hsv = np.clip(hsv, 0, 255).astype(np.uint8)
out = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR).astype(np.float32) / 255.0
out = np.clip(out ** 1.06, 0, 1)                     # a bit more mid-tone contrast
out = (out * 255).astype(np.uint8)
cv2.imwrite(dst, out)
