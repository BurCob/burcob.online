# Шари ілюстрацій послуг (v19): з кожної статичної картинки вирізаємо 2–3 деталі (GrabCut по прямокутнику),
# під ними «зашиваємо» плиту (inpaint). Плита + деталі в спокої = рівно та сама картинка, що й раніше;
# GSAP рухає деталі (transform/opacity). Вихід: assets/origami/layers/<slug>-plate(-480).webp, <slug>-dN.webp, layers.json
# python3 layers.py [--preview DIR]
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
if prev: os.makedirs(prev, exist_ok=True)
meta = {}
tot = 0
for slug, dets in D.items():
    im = np.array(Image.open(SRC.format(slug)).convert("RGB"))
    H, W = im.shape[:2]
    bgr = cv2.cvtColor(im, cv2.COLOR_RGB2BGR)
    hole = np.zeros((H, W), np.uint8)
    items = []
    for k, (x0, y0, x1, y1, kind) in enumerate(dets):
        if not kind: continue
        mask = np.zeros((H, W), np.uint8)
        bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
        cv2.grabCut(bgr, mask, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
        m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
        # найбільша зв'язна компонента + заповнення дірок (крім «вікон» у шестерні — їх лишає grabcut)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        if n > 1:
            big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = np.where(lab == big, 255, 0).astype(np.uint8)
        if kind in ("spin", "spinr"):
            # шестерні/діаграма обертаються: обрізаємо колом, щоб не захопити сусідні шматки (стрілку тощо)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; r = min(x1 - x0, y1 - y0) / 2 * 0.95
            yy, xx = np.mgrid[0:H, 0:W]; m[(xx - cx) ** 2 + (yy - cy) ** 2 > r * r] = 0
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        hole |= cv2.dilate(m, np.ones((7, 7), np.uint8))
        a = cv2.GaussianBlur(m, (0, 0), 0.9)
        ys, xs = np.nonzero(a > 8)
        bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        rgba = np.dstack([im, a])[by0:by1, bx0:bx1]
        items.append(dict(k=len(items) + 1, kind=kind, box=[int(bx0), int(by0), int(bx1), int(by1)], rgba=rgba))
    plate = cv2.inpaint(bgr, hole, 9, cv2.INPAINT_TELEA)
    plate = cv2.cvtColor(plate, cv2.COLOR_BGR2RGB)
    P = Image.fromarray(plate)
    for w, suf in ((800, ""), (480, "-480")):
        fn = f"{OUT}/{slug}-plate{suf}.webp"; P.resize((w, w * 3 // 4), Image.LANCZOS).save(fn, quality=84, method=6); tot += os.path.getsize(fn)
    ml = []
    for it in items:
        fn = f"{OUT}/{slug}-d{it['k']}.webp"
        Ri = Image.fromarray(it["rgba"], "RGBA")
        Ri.save(fn, quality=84, method=6, alpha_quality=90); tot += os.path.getsize(fn)
        fn2 = f"{OUT}/{slug}-d{it['k']}-480.webp"
        Ri.resize((max(1, round(Ri.width * 0.6)), max(1, round(Ri.height * 0.6))), Image.LANCZOS).save(fn2, quality=84, method=6, alpha_quality=90); tot += os.path.getsize(fn2)
        x0, y0, x1, y1 = it["box"]
        ml.append({"k": it["k"], "kind": it["kind"], "l": round(x0 / W * 100, 3), "t": round(y0 / H * 100, 3), "w": round((x1 - x0) / W * 100, 3), "h": round((y1 - y0) / H * 100, 3), "px": [x0, y0, x1 - x0, y1 - y0]})
    meta[slug] = ml
    if prev:
        comp = P.copy().convert("RGBA")
        for it in items:
            comp.alpha_composite(Image.fromarray(it["rgba"], "RGBA"), (it["box"][0], it["box"][1]))
        diff = np.abs(np.array(comp.convert("RGB")).astype(int) - im.astype(int)).max(2)
        sheet = Image.new("RGB", (W * 3, H), "white")
        sheet.paste(Image.fromarray(im), (0, 0)); sheet.paste(P, (W, 0))
        dbg = Image.fromarray(im).convert("RGBA"); ov = np.zeros((H, W, 4), np.uint8); ov[..., 0] = 255; ov[..., 3] = (hole > 0) * 120
        dbg.alpha_composite(Image.fromarray(ov, "RGBA")); sheet.paste(dbg.convert("RGB"), (W * 2, 0))
        sheet.save(f"{prev}/{slug}.png")
        print(slug, "max diff composed vs original (p99)", int(np.percentile(diff, 99)), "items", [(m["kind"], m["px"]) for m in ml])
json.dump(meta, open(f"{OUT}/layers.json", "w"), indent=1)
print("total layer bytes", tot)
