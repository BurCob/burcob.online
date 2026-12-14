# Векторна сцена «Автоматизація» (inline SVG, 800×600). python3 automation.py > automation.svg
# Шестерні мають однаковий модуль, тож зчіплюються: кут кожної = a0 + θ·k (k = −N1/Nі, протилежні напрямки).
import math
M = 11.0                                  # модуль: діаметр ділильного кола = M·N
def f(v): return f"{v:.1f}".rstrip("0").rstrip(".")
def gear_path(N, holes=0, hole_r=0, hole_at=0, hub=0):
    rp = M * N / 2; ra = rp + M * 0.85; rf = rp - M * 1.05
    p = 2 * math.pi / N
    tip = p * 0.185; pit = p * 0.245; root = p * 0.29        # півкути: вершина, ділильне коло, основа
    pts = []
    for k in range(N):
        c = k * p
        def P(r, a): return (r * math.cos(a), r * math.sin(a))
        pts.append(("L", P(rf, c - root)))
        pts.append(("L", P(rp, c - pit)))
        pts.append(("L", P(ra, c - tip)))
        pts.append(("A", P(ra, c + tip), ra))
        pts.append(("L", P(rp, c + pit)))
        pts.append(("L", P(rf, c + root)))
        pts.append(("A", P(rf, c + p - root), rf))
    d = f"M{f(pts[0][1][0])} {f(pts[0][1][1])}"
    for t in pts[1:]:
        x, y = t[1]
        d += f"L{f(x)} {f(y)}" if t[0] == "L" else f"A{f(t[2])} {f(t[2])} 0 0 1 {f(x)} {f(y)}"
    d += "Z"
    def circ(r, cx=0, cy=0):  # проти год. стрілки — дірка при nonzero
        return f"M{f(cx + r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx - r)} {f(cy)}A{f(r)} {f(r)} 0 1 0 {f(cx + r)} {f(cy)}Z"
    for i in range(holes):
        a = 2 * math.pi * i / holes + math.pi / holes
        d += circ(hole_r, hole_at * math.cos(a), hole_at * math.sin(a))
    if hub: d += circ(hub)
    return d, rp, ra, rf

G = [  # id, N, centre, кольори (клас), отвори
    dict(id="g1", N=16, c=(302, 226), cls="sv-g1", holes=6, hr=12),
    dict(id="g2", N=12, c=None, cls="sv-g2", holes=5, hr=9),
    dict(id="g3", N=10, c=None, cls="sv-g3", holes=4, hr=8),
]
r1 = M * 16 / 2
a12 = math.radians(-12); a13 = math.radians(64)
c1 = G[0]["c"]
G[1]["c"] = (c1[0] + M * (16 + 12) / 2 * math.cos(a12), c1[1] + M * (16 + 12) / 2 * math.sin(a12))
G[2]["c"] = (c1[0] + M * (16 + 10) / 2 * math.cos(a13), c1[1] + M * (16 + 10) / 2 * math.sin(a13))
# фази: зуб G1 точно на лінії G1→G2; G2 западиною назустріч; G3 — з поправкою на зсув зубів G1 уздовж a13
p1 = 2 * math.pi / 16
A1 = a12
def ph(Ni, aij):
    pi_ = 2 * math.pi / Ni
    delta = ((aij - A1) % p1)
    if delta > p1 / 2: delta -= p1
    return aij + math.pi + pi_ / 2 + delta * 16 / Ni
A = [A1, ph(12, a12), ph(10, a13)]

out = []
w = out.append
w('<svg class="svc-svg" data-scene="automation" viewBox="0 0 800 600" width="800" height="600" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">')
w('<defs>')
w('<radialGradient id="au-bg" cx="46%" cy="40%" r="75%"><stop offset="0" class="sv-bg-c"/><stop offset="1" class="sv-bg-e"/></radialGradient>')
w('<filter id="au-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>')
w('<filter id="au-soft2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>')
for g in G:
    rp = M * g["N"] / 2
    d, rp, ra, rf = gear_path(g["N"])
    g.update(rp=rp, ra=ra, rf=rf)
    w(f'<path id="au-{g["id"]}" d="{d}"/>')
    # світла половина грані (згин паперу), обрізана по шестерні
    w(f'<clipPath id="au-{g["id"]}-c"><use href="#au-{g["id"]}"/></clipPath>')
w('</defs>')
w('<rect width="800" height="600" fill="url(#au-bg)"/>')

# --- стрічка-цикл: еліпс навколо шестерень, закінчується стрілкою біля конвеєра
cx, cy, rx, ry = 340, 302, 250, 202
def E2(t): return (cx + (rx-7.5) * math.cos(math.radians(t)), cy + (ry-7.5) * math.sin(math.radians(t)))
def E(t): return (cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t)))
t0, t1 = -63, 74
s0, s1 = E(t0), E(t1)
rib = f"M{f(s0[0])} {f(s0[1])}A{rx} {ry} 0 1 0 {f(s1[0])} {f(s1[1])}"
tx, ty = rx * math.sin(math.radians(t1)), -ry * math.cos(math.radians(t1)); L = math.hypot(tx, ty); tx, ty = tx / L, ty / L
nx, ny = -ty, tx
hb, hl = 34, 50
head = [(s1[0] + nx * hb, s1[1] + ny * hb), (s1[0] + tx * hl, s1[1] + ty * hl), (s1[0] - nx * hb, s1[1] - ny * hb)]
headp = "M" + "L".join(f"{f(x)} {f(y)}" for x, y in head) + "Z"
headhalf = f"M{f(head[0][0])} {f(head[0][1])}L{f(head[1][0])} {f(head[1][1])}L{f(s1[0])} {f(s1[1])}Z"

# --- конвеєр
bx0, bx1, by = 492, 646, 420      # кінці стрічки і верх
BW, PH = 30, 34
SX, SY = 702, 492                    # глибина верхньої грані, висота боковини

# --- тіні (статичні, одна розмита група)
w('<g class="sv-shadow" filter="url(#au-soft)">')
w(f'<path d="{rib}" transform="translate(10 22)" fill="none" stroke-width="30"/>')
w(f'<path d="{headp}" transform="translate(10 22)"/>')
for g in G:
    w(f'<circle cx="{f(g["c"][0] + 12)}" cy="{f(g["c"][1] + 24)}" r="{f(g["rp"] + 4)}"/>')
w(f'<g transform="translate(-62 -54) scale(1.13)"><rect x="{bx0 - 14 + 10}" y="{by + 20}" width="{bx1 - bx0 + 28}" height="{BW + PH}" rx="22"/><ellipse cx="{SX+8}" cy="{SY+8}" rx="42" ry="14"/></g>')
w('</g>')

# стрічка: товщина (нижній край) + лицьова сторона + згин + «біжучий» відблиск
w('<g id="au-loop">')
w(f'<path d="{rib}" transform="translate(0 10)" class="sv-rib-e" fill="none" stroke-width="30"/>')
w(f'<path d="{headp}" transform="translate(0 10)" class="sv-rib-e"/>')
w(f'<path d="{rib}" class="sv-rib" fill="none" stroke-width="30"/>')
ribi = f"M{f(E2(t0)[0])} {f(E2(t0)[1])}A{rx-7.5} {ry-7.5} 0 1 0 {f(E2(t1)[0])} {f(E2(t1)[1])}"
w(f'<path d="{ribi}" class="sv-rib-l" fill="none" stroke-width="15"/>')
w(f'<path d="{rib}" class="sv-seg" fill="none" stroke-width="30" stroke-dasharray="1.2 118"/>')
w(f'<path d="{headp}" class="sv-rib"/>')
w(f'<path d="{headhalf}" class="sv-rib-l"/>')
w(f'<path id="au-glint" d="{rib}" class="sv-glint" opacity="0" fill="none" stroke-width="22" stroke-dasharray="0 2000" stroke-linecap="round"/>')
w('</g>')

# шестерні: боковини (кілька копій зсунуто вниз), грань, світла половина, втулка
DEP = 11
for g in G:
    x, y = g["c"]; a0 = math.degrees(A[G.index(g)])
    k = -16 / g["N"] if g["id"] != "g1" else 1
    w(f'<g id="au-{g["id"]}w" data-gear data-k="{f(k)}" data-a0="{f(a0)}" transform="translate({f(x)} {f(y)})">')
    for dy in [DEP * (8 - i) / 8 for i in range(8)]:
        w(f'<g transform="translate(0 {f(dy)})"><use data-rot href="#au-{g["id"]}" class="{g["cls"]}-s" transform="rotate({f(a0)})"/></g>')
    pr = g["rf"] - 7; hr = g["rp"] * 0.24; ha = g["rp"] * 0.6
    holes = "".join(f'<circle cx="{f(ha*math.cos(2*math.pi*i/g["holes"]))}" cy="{f(ha*math.sin(2*math.pi*i/g["holes"]))}" r="{g["hr"]}" class="{g["cls"]}-s"/>' for i in range(g["holes"]))
    holes_l = "".join(f'<circle cx="{f(ha*math.cos(2*math.pi*i/g["holes"]))}" cy="{f(ha*math.sin(2*math.pi*i/g["holes"])+2.5)}" r="{g["hr"]-1}" class="sv-hole"/>' for i in range(g["holes"]))
    w(f'<g data-rot transform="rotate({f(a0)})"><use href="#au-{g["id"]}" class="{g["cls"]} sv-edge"/>'
      f'<path clip-path="url(#au-{g["id"]}-c)" class="{g["cls"]}-l" d="M{-g["ra"]-2} 0L{g["ra"]+2} 0L{g["ra"]+2} {-g["ra"]-2}L{-g["ra"]-2} {-g["ra"]-2}Z"/>'
      f'<circle r="{f(pr)}" class="{g["cls"]}-p"/>'
      f'<path d="M{f(-pr)} 0A{f(pr)} {f(pr)} 0 0 1 {f(pr)} 0Z" class="{g["cls"]}-pl"/>'
      f'{holes}<g opacity=".3">{holes_l}</g></g>')
    hr = g["rp"] * 0.24
    # втулка (кругла — освітлення не обертається) і вісь
    w(f'<circle cy="4" r="{f(hr + 10)}" class="sv-ds"/><circle cy="2.5" r="{f(hr + 9)}" class="{g["cls"]}-s"/><circle r="{f(hr + 9)}" class="{g["cls"]}-h"/>')
    w(f'<circle r="{f(hr)}" class="sv-hole-w"/>')
    w(f'<clipPath id="au-{g["id"]}-hc"><circle r="{f(hr)}"/></clipPath>')
    w(f'<circle cy="{f(hr * .32)}" r="{f(hr * .98)}" class="sv-hole" clip-path="url(#au-{g["id"]}-hc)"/>')
    w(f'<circle cy="{f(hr*.18)}" r="{f(hr * .36)}" class="sv-axle"/><circle cx="{f(-hr*.1)}" cy="{f(hr*.08)}" r="{f(hr * .12)}" class="sv-axle-l"/>')
    w('</g>')

# конвеєр: боковина з торцями роликів, верхня стрічка з планками, ніжки
w('<g id="au-machine" transform="translate(-62 -54) scale(1.13)"><g id="au-belt">')
for lx in (bx0 + 34, bx1 - 34):
    w(f'<path d="M{lx-7} {by+BW+PH-6}L{lx-10} {by+BW+PH+28}H{lx+10}L{lx+7} {by+BW+PH-6}Z" class="sv-leg"/><rect x="{lx-14}" y="{by+BW+PH+26}" width="28" height="5" rx="2.5" class="sv-leg"/>')
R = (BW + PH) / 2
w(f'<rect x="{bx0 - R}" y="{by}" width="{bx1 - bx0 + 2*R}" height="{BW + PH}" rx="{R}" class="sv-panel-e"/>')
w(f'<rect x="{bx0 - R}" y="{by}" width="{bx1 - bx0 + 2*R}" height="{BW + PH - 5}" rx="{R - 2}" class="sv-panel"/>')
w(f'<rect x="{bx0 - R + 8}" y="{by + 4}" width="{bx1 - bx0 + 2*R - 16}" height="{BW - 6}" rx="{(BW-6)/2}" class="sv-belt"/>')
w(f'<line id="au-slats" x1="{bx0 - R + 20}" y1="{by + 4 + (BW-6)/2}" x2="{bx1 + R - 20}" y2="{by + 4 + (BW-6)/2}" class="sv-slat" stroke-width="{BW - 10}" stroke-dasharray="3 19"/>')
# торці роликів
nroll = 6
for i in range(nroll):
    rxp = bx0 + (bx1 - bx0) * i / (nroll - 1)
    ryp = by + BW + (PH - 5) / 2 + 1
    w(f'<g transform="translate({f(rxp)} {f(ryp)})"><circle r="10.5" class="sv-cap"/><circle r="10.5" cy="-1.2" class="sv-cap-t"/><g data-roll transform="rotate(0)"><circle r="2.6" cx="5" class="sv-cap-l"/></g><circle r="2.2" class="sv-cap-c"/></g>')
w('</g>')

# сканер-арка над стрічкою (документ проходить «обробку»)
gx = (bx0 + bx1) / 2 + 6
w('<g id="au-gate">')
w(f'<path d="M{gx-44} {by+14}V{by-46}Q{gx-44} {by-58} {gx-32} {by-58}H{gx+32}Q{gx+44} {by-58} {gx+44} {by-46}V{by+14}H{gx+37}V{by-48}H{gx-37}V{by+14}Z" class="sv-gate-e" transform="translate(0 4)"/>')
w(f'<path d="M{gx-44} {by+14}V{by-46}Q{gx-44} {by-58} {gx-32} {by-58}H{gx+32}Q{gx+44} {by-58} {gx+44} {by-46}V{by+14}H{gx+37}V{by-48}H{gx-37}V{by+14}Z" class="sv-gate"/>')
w(f'<path d="M{gx-44} {by-46}Q{gx-44} {by-58} {gx-32} {by-58}H{gx}V{by-50}H{gx-37}V{by+14}H{gx-44}Z" class="sv-gate-l"/>')
w(f'<rect x="{gx-12}" y="{by-55}" width="24" height="6" rx="3" class="sv-led" id="au-led"/>')
w('</g>')
# стос готових документів у кінці
w('<g id="au-stack">')
for i in range(5):
    yy = SY - i * 5
    w(f'<g transform="translate({SX} {yy})"><path d="M-36 9L32 9L36 -9L-32 -9Z" class="sv-paper-e" transform="translate(0 3)"/><path d="M-36 9L32 9L36 -9L-32 -9Z" class="sv-paper"/></g>')
w(f'<path d="M-20 -3.5H-2" transform="translate({SX} {SY-20})" class="sv-head-ink"/><path d="M-22 1.5H12M-23.5 5H6" transform="translate({SX} {SY-20})" class="sv-ink"/>')
w('</g>')
# документи на стрічці (рухає JS; у спокої/без JS — на своїх місцях)
DY = by + 4 + (BW - 6) / 2 - 1
w(f'<g id="au-docs" data-x0="{bx0-10}" data-x1="{bx1+10}" data-y="{f(DY)}" data-sx="{SX}" data-sy="{SY-26}" data-gx="{f(gx)}">')
for i, sx in enumerate((bx0 - 10 + 50, bx0 - 10 + 145, bx0 - 10 + 240)):
    w(f'<g data-doc transform="translate({f(sx)} {f(DY)})"' + (' opacity="0"' if i == 2 else '') + '><path d="M-30 9L26 9L30 -9L-26 -9Z" class="sv-paper-e" transform="translate(0 3)"/>'
      '<path d="M-30 9L26 9L30 -9L-26 -9Z" class="sv-paper"/><path d="M19 -9L30 -9L28 -1Z" class="sv-paper-f"/>'
      '<path d="M-20 -3.5H-2" class="sv-head-ink"/><path d="M-22 1.5H12M-23.5 5H6" class="sv-ink"/></g>')
w('</g>')
w('</g></svg>')
import sys
sys.stdout.write("".join(out))
sys.stderr.write(f"centres {[(round(g['c'][0],1), round(g['c'][1],1)) for g in G]} belt {bx0}-{bx1} y{by}\n")
