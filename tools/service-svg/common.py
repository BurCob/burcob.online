# Спільні помічники для векторних сцен послуг (800×600, той самий стиль, що «Автоматизація»).
# Правило для анімації: елемент, який рухає GSAP (id), не має власного transform у розмітці — позиція задається обгорткою.
import math

def f(v):
    s = f"{v:.1f}"
    return s.rstrip("0").rstrip(".") if "." in s else s

def P(pts):
    return "M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z"

def R(x, y, w, h, r=0):
    if not r:
        return P([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])
    return (f"M{f(x + r)} {f(y)}H{f(x + w - r)}A{f(r)} {f(r)} 0 0 1 {f(x + w)} {f(y + r)}V{f(y + h - r)}"
            f"A{f(r)} {f(r)} 0 0 1 {f(x + w - r)} {f(y + h)}H{f(x + r)}A{f(r)} {f(r)} 0 0 1 {f(x)} {f(y + h - r)}"
            f"V{f(y + r)}A{f(r)} {f(r)} 0 0 1 {f(x + r)} {f(y)}Z")

def C(cx, cy, r):
    return f"M{f(cx + r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx - r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx + r)} {f(cy)}Z"

def E(cx, cy, rx, ry):
    return f"M{f(cx + rx)} {f(cy)}A{f(rx)} {f(ry)} 0 1 0 {f(cx - rx)} {f(cy)}A{f(rx)} {f(ry)} 0 1 0 {f(cx + rx)} {f(cy)}Z"

class Scene:
    def __init__(self, p, slug, vb="0 0 800 600"):
        self.p, self.slug, self.o, self.sh, self.defs, self.vb = p, slug, [], [], [], vb

    def w(self, s):
        self.o.append(s)

    def path(self, d, cls, extra=""):
        self.w(f'<path d="{d}" class="{cls}"{(" " + extra) if extra else ""}/>')

    def ext(self, d, face, side, dep=10, steps=1, extra="", sx=0):
        """Паперова товщина: копії форми зсунуті вниз (steps>1 — для скошених країв)."""
        for i in range(steps, 0, -1):
            k = i / steps
            self.w(f'<path d="{d}" class="{side}" transform="translate({f(sx * k)} {f(dep * k)})"/>')
        self.path(d, face, extra)

    def shadow(self, d, dx=10, dy=20):
        self.sh.append(f'<path d="{d}" transform="translate({dx} {dy})"/>')

    def out(self):
        p = self.p
        head = (f'<svg class="svc-svg" data-scene="{self.slug}" viewBox="{self.vb}" width="800" height="600" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'
                f'<defs><radialGradient id="{p}-bg" cx="46%" cy="40%" r="75%"><stop offset="0" class="sv-bg-c"/><stop offset="1" class="sv-bg-e"/></radialGradient>'
                f'<filter id="{p}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>'
                + "".join(self.defs) + '</defs>'
                f'<rect width="800" height="600" fill="url(#{p}-bg)"/>'
                f'<g class="sv-shadow" filter="url(#{p}-soft)">' + "".join(self.sh) + '</g>')
        return head + "".join(self.o) + "</svg>"
