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
blue = (h > 100) & (h < 130) & (s > 35)
spots = (v < 80) & ~blue                              # маски — з оригінальних значень
cream = (s < 60) & (v > 150)
s[orange] = np.minimum(s[orange] * 1.24, 255)          # v10.1: глибша теракота (референс), без «кислоти»
v[orange] *= 0.83
s[blue] = np.minimum(s[blue] * 1.2, 255)
v[blue] *= 0.76                                       # насиченіший, темніший сланцево-синій
v[spots] *= 0.72                                      # темні плями й контури темніші
s[cream] = np.minimum(s[cream] * 1.1 + 5, 255)          # білі — кремові, не сірі
v[cream] = np.minimum(v[cream] * 1.04 + 3, 255)
hsv = np.clip(hsv, 0, 255).astype(np.uint8)
out = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR).astype(np.float32) / 255.0
out = np.clip(out ** 1.06, 0, 1)                     # a bit more mid-tone contrast
out = np.clip((out - 0.5) * 1.06 + 0.5, 0, 1)        # v10.1: трохи більше загального контрасту
out = (out * 255).astype(np.uint8)
cv2.imwrite(dst, out)
