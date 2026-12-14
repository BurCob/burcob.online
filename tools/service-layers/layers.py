# Шари ілюстрацій послуг (v20). Основа — ОРИГІНАЛЬНА картинка без змін (у спокої видно лише її: піксель-у-піксель).
# Деталі (GrabCut по прямокутнику) — точні вирізки з того самого декодованого оригіналу 800×600, WebP q92 з lossless-альфою (exact),
# гладкий контур + feather ~1 px; до кожної — м'яка тінь-силует. Під час руху деталь «піднімається» до глядача:
# масштаб ≥ зсуву, тож вона завжди накриває свій слід на основі — жодних латок/inpaint.
# Вихід: assets/origami/layers/<slug>-dN.webp, <slug>-dN-sh.webp, layers.json.  python3 layers.py [--preview DIR]
import cv2, numpy as np, json, os, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
SRC = ROOT + "/assets/origami/service-{}-teal.webp"
OUT = ROOT + "/assets/origami/layers"
# прямокутники деталей у координатах 800×600: (x0, y0, x1, y1, тип руху)
D = {
  "sites": [(474, 150, 572, 244, "float"), (472, 460, 622, 552, "press"), (186, 190, 470, 300, "drift")],
  "automation": [(200, 74, 382, 254, "spin"), (366, 144, 522, 300, "spinr"), (1000, 0, 0, 0, "")],
  "admin": [(508, 292, 636, 420, "spin"), (500, 192, 646, 270, "float"), (368, 310, 490, 364, "press")],
  "integrations": [(490, 50, 670, 204, "float"), (138, 378, 294, 508, "drift"), (298, 212, 476, 334, "press")],
  "erp": [(354, 296, 644, 580, "float"), (226, 86, 532, 250, "slide")],
  "saas": [(500, 344, 648, 536, "float"), (156, 330, 326, 490, "drift"), (82, 412, 190, 508, "spin"), (634, 448, 718, 520, "spinr")],
}
prev = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith(".webp"): os.remove(os.path.join(OUT, f))
if prev: os.makedirs(prev, exist_ok=True)
SHPAD = 14
meta = {}; tot = 0
for slug, dets in D.items():
    im = np.array(Image.open(SRC.format(slug)).convert("RGB"))
    H, W = im.shape[:2]
    bgr = cv2.cvtColor(im, cv2.COLOR_RGB2BGR)
    ml = []
    for (x0, y0, x1, y1, kind) in dets:
        if not kind: continue
        mask = np.zeros((H, W), np.uint8)
        bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
        cv2.grabCut(bgr, mask, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
        m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
        if kind in ("spin", "spinr"):
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; r = min(x1 - x0, y1 - y0) / 2 * 0.95
            yy, xx = np.mgrid[0:H, 0:W]; m[(xx - cx) ** 2 + (yy - cy) ** 2 > r * r] = 0
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        if n > 1:
            big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = np.where(lab == big, 255, 0).astype(np.uint8)
        # дірки всередині силуету — заповнюємо (окрім великих «вікон»), контур згладжуємо: blur + поріг
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        fill = np.zeros_like(m); cv2.drawContours(fill, cnts, -1, 255, -1)
        m = fill
        m = (cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6) > 127).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((3, 3), np.uint8))          # +1 px, щоб край деталі не «з'їдав» контур
        a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)  # feather ~1 px
        a = np.clip(a, 0, 255).astype(np.uint8)
        ys, xs = np.nonzero(a > 2)
        bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        rgba = np.dstack([im, a])[by0:by1, bx0:bx1].copy()
        rgba[rgba[..., 3] == 0, :3] = 0
        k = len(ml) + 1
        fn = f"{OUT}/{slug}-d{k}.webp"
        Image.fromarray(rgba, "RGBA").save(fn, quality=92, alpha_quality=100, method=6, exact=True); tot += os.path.getsize(fn)
        # тінь: силует, розмитий, темно-бірюзово-сірий; з полями SHPAD
        sh = np.zeros((by1 - by0 + 2 * SHPAD, bx1 - bx0 + 2 * SHPAD), np.float32)
        sh[SHPAD:-SHPAD, SHPAD:-SHPAD] = m[by0:by1, bx0:bx1] / 255.0
        sh = cv2.GaussianBlur(sh, (0, 0), 5.5)
        shimg = np.dstack([np.full(sh.shape, 14, np.uint8), np.full(sh.shape, 38, np.uint8), np.full(sh.shape, 36, np.uint8), (np.clip(sh, 0, 1) * 150).astype(np.uint8)])
        fs = f"{OUT}/{slug}-d{k}-sh.webp"
        Si = Image.fromarray(shimg, "RGBA"); Si = Si.resize((max(2, Si.width // 2), max(2, Si.height // 2)), Image.LANCZOS)  # розмита — вистачає половини
        Si.save(fs, quality=70, alpha_quality=70, method=6); tot += os.path.getsize(fs)
        ml.append({"k": k, "kind": kind, "l": round(bx0 / W * 100, 4), "t": round(by0 / H * 100, 4), "w": round((bx1 - bx0) / W * 100, 4),
                   "px": [int(bx0), int(by0), int(bx1 - bx0), int(by1 - by0)], "pad": SHPAD})
        if prev:
            # перевірка: деталь поверх оригіналу в спокої = оригінал
            base = Image.fromarray(im).convert("RGBA"); base.alpha_composite(Image.open(fn).convert("RGBA"), (int(bx0), int(by0)))
            dd = np.abs(np.array(base.convert("RGB")).astype(int) - im.astype(int)).max()
            print(slug, k, kind, "box", ml[-1]["px"], "rest max diff", dd, "bytes", os.path.getsize(fn), os.path.getsize(fs))
    meta[slug] = ml
json.dump(meta, open(f"{OUT}/layers.json", "w"), indent=1)
print("total layer bytes", tot)
