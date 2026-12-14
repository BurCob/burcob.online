# «Інтеграції»: два вузли-шестикутники (орігамі-грані) з'єднані штекером, орбіта-цикл, повідомлення (бульбашка) і монети (оплати).
# Анімація (svgIntegrations): орбіта й лінії-зв'язки малюються (dashoffset), штекер входить у гніздо, «пакети» біжать лініями,
# з бульбашки вилітає конверт, на стос падає монета.
import sys, math
from common import Scene, R, P, C, E, f
S = Scene("in", "integrations"); w = S.w
def hexpts(cx, cy, r, sy=0.78, rot=0):
    return [(cx + r * math.cos(math.radians(60 * i + rot)), cy + r * sy * math.sin(math.radians(60 * i + rot))) for i in range(6)]
H1 = (258, 236, 96); H2 = (540, 322, 96)
# орбіта
OCX, OCY, ORX, ORY = 396, 292, 300, 150
orb = f"M{OCX - ORX} {OCY}A{ORX} {ORY} 0 1 1 {OCX + ORX} {OCY}A{ORX} {ORY} 0 1 1 {OCX - ORX} {OCY}"
S.shadow(P(hexpts(*H1)), 12, 26); S.shadow(P(hexpts(*H2)), 12, 26)
S.shadow(E(196, 482, 52, 22), 8, 14)
S.sh.append(f'<path d="{orb}" transform="translate(8 16) rotate(-8 {OCX} {OCY})" fill="none" stroke-width="12"/>')
w(f'<g transform="rotate(-8 {OCX} {OCY})">')
w(f'<path d="{orb}" class="s-t1" stroke-width="14" transform="translate(0 6)" id="in-orbe" pathLength="1" stroke-dasharray="1 1" style="stroke:var(--sv-g1-s);stroke-linecap:butt"/>')
w(f'<path d="{orb}" class="s-t1" stroke-width="14" id="in-orb" pathLength="1" stroke-dasharray="1 1" style="stroke-linecap:butt"/>')
w('</g>')
# лінії-зв'язки до бульбашки й монет (малюються, по них біжать пакети)
L1 = "M580 272C622 240 644 214 636 182"
L2 = "M224 300C190 352 186 398 196 440"
w(f'<path id="in-l1" d="{L1}" class="s-t1" stroke-width="3" pathLength="1" stroke-dasharray="1 1" opacity=".75" style="stroke-linecap:butt"/>')
w(f'<path id="in-l2" d="{L2}" class="s-t1" stroke-width="3" pathLength="1" stroke-dasharray="1 1" opacity=".75" style="stroke-linecap:butt"/>')
def hexnode(cx, cy, r, a, b, s, pid):
    pts = hexpts(cx, cy, r)
    w(f'<g transform="translate(0 0)"><g id="{pid}">')
    for k in range(10, 0, -1):
        w(f'<path d="{P(pts)}" class="{s}" transform="translate(0 {f(2.4 * k)})"/>')
    for i in range(6):
        tri = [(cx, cy), pts[i], pts[(i + 1) % 6]]
        w(f'<path d="{P(tri)}" class="{a if i % 2 else b}"/>')
    w(f'<path d="{P(pts)}" fill="none" class="s-sh" stroke-width="1" opacity=".18"/>')
    w('</g></g>')
# монети (оплати) — стос, верхня падає
def coin(cx, cy, cid=None):
    o = f'<g id="{cid}">' if cid else '<g>'
    o += (f'<path d="M{cx - 46} {cy}V{cy + 9}A46 18 0 0 0 {cx + 46} {cy + 9}V{cy}Z" class="c-she"/>'
          f'<path d="{E(cx, cy, 46, 18)}" class="c-sh"/><path d="{E(cx, cy, 33, 12)}" class="s-line" stroke-width="2"/></g>')
    w(o)
for i in range(3):
    coin(196, 476 - i * 10)
coin(196, 446, "in-coin")
hexnode(*H1, "sv-g1", "sv-g1-l", "sv-g1-s", "in-h1")
hexnode(*H2, "sv-g2", "sv-g2-l", "sv-g2-s", "in-h2")
# штекер (на H1) і гніздо (на H2) на лінії між вершинами шестикутників
A = (H1[0] + H1[2], H1[1]); Bv = (H2[0] - H2[2], H2[1])
MX, MY = (A[0] + Bv[0]) / 2, (A[1] + Bv[1]) / 2
ang = math.degrees(math.atan2(Bv[1] - A[1], Bv[0] - A[0])); half = math.hypot(Bv[0] - A[0], Bv[1] - A[1]) / 2
w(f'<g transform="translate({f(MX)} {f(MY)}) rotate({ang:.1f})">')
w(f'<path d="M48 0H{f(half + 6)}" class="s-k" stroke-width="11" style="stroke:var(--sv-g2-s)"/>')
w(f'<path d="{R(0, -24, 50, 48, 5)}" class="sv-g2-s" transform="translate(0 7)"/><path d="{R(0, -24, 50, 48, 5)}" class="sv-g2"/><path d="{R(0, -24, 50, 18, 5)}" class="sv-g2-l"/>')
w(f'<path d="{R(-2, -14, 9, 28, 2)}" class="c-k"/>')
w('</g>')
w(f'<g transform="translate({f(MX)} {f(MY)}) rotate({ang:.1f})"><g id="in-plug">')
w(f'<path d="M{f(-half - 6)} 0H-50" class="s-k" stroke-width="11" style="stroke:var(--sv-g1-s)"/>')
w(f'<path d="M-14 -8H5M-14 8H5" class="s-k" stroke-width="5"/>')
w(f'<path d="{R(-56, -22, 44, 44, 5)}" class="c-she" transform="translate(0 7)"/><path d="{R(-56, -22, 44, 44, 5)}" class="c-sh"/><path d="{R(-56, -22, 44, 16, 5)}" class="c-shf"/>')
w('</g></g>')
# бульбашка-повідомлення (орігамі) + конверт, що вилітає
B = [(588, 94), (668, 82), (704, 124), (676, 168), (606, 172), (578, 134)]
bc = (640, 128)
S.shadow(P(B), 10, 20)
w('<g>')
for k in range(5, 0, -1):
    w(f'<path d="{P(B)}" class="sv-g1-s" transform="translate(0 {2 * k})"/><path d="{P([(612, 168), (602, 204), (640, 166)])}" class="sv-g1-s" transform="translate(0 {2 * k})"/>')
w(f'<path d="{P([(612, 168), (602, 204), (640, 166)])}" class="sv-g1"/>')
for i in range(6):
    w(f'<path d="{P([bc, B[i], B[(i + 1) % 6]])}" class="{"sv-g1-l" if i % 2 else "sv-g1"}"/>')
w(f'<path d="M620 120H662M620 134H650" class="s-sh" stroke-width="4"/>')
w('</g>')
w(f'<g transform="translate(640 120)"><g id="in-env" opacity="0"><path d="{R(-20, -14, 40, 28, 3)}" class="c-sh s-k" stroke-width="1.5"/><path d="M-20 -14L0 2L20 -14" class="s-k" stroke-width="1.5"/></g></g>')
# пакети (у спокої сховані)
for i in (1, 2):
    w(f'<g id="in-pk{i}" opacity="0"><path d="{R(-9, -9, 18, 18, 3)}" class="sv-g2-l s-k" stroke-width="2"/></g>')
sys.stdout.write(S.out())
