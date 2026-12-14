# «SaaS і безпека»: хмара з паперових граней, стос вікон-екранів, аватар користувача, замок і кристали.
# Анімація (svgSaas): вікна складаються в стос, замок клацає (дужка опускається), кристали повільно кружляють, текст «друкується».
import sys, math, random
from common import Scene, R, P, C, f
S = Scene("sa", "saas"); w = S.w
random.seed(7)
def puff(cx, cy, r, n, a, b, sy=0.78, jit=0.12, rot=0):
    pts = []
    for i in range(n):
        ang = 2 * math.pi * i / n + rot
        rr = r * (1 + random.uniform(-jit, jit))
        pts.append((cx + rr * math.cos(ang), cy + rr * sy * math.sin(ang)))
    out = ""
    c2 = (cx + r * 0.08, cy - r * 0.1)
    for i in range(n):
        out += f'<path d="{P([c2, pts[i], pts[(i + 1) % n]])}" class="{a if i % 2 else b}"/>'
    return out, pts
S.shadow(P([(170, 300), (300, 170), (520, 150), (640, 260), (600, 380), (210, 380)]), 10, 24)
# хмара
w('<g id="sa-cloud">')
for (cx, cy, r, n, a, b) in [(250, 300, 76, 7, "sv-g2-l", "sv-g2"), (560, 280, 92, 7, "c-sh", "c-shf"), (330, 236, 104, 8, "c-shf", "c-sh"), (452, 190, 128, 9, "sv-g2", "sv-g2-l")]:
    o, _ = puff(cx, cy, r, n, a, b)
    w(o)
w('</g>')
# вікна (у спокої — стос)
def win(i, x, y, ww, hh, bar, content):
    S.shadow(R(x, y, ww, hh, 5), 8, 14)
    w(f'<g id="sa-w{i}"><path d="{R(x, y + 6, ww, hh, 5)}" class="c-she"/><path d="{R(x, y, ww, hh, 5)}" class="c-sh"/>'
      f'<path d="M{x + 5} {y}H{x + ww - 5}A5 5 0 0 1 {x + ww} {y + 5}V{y + 24}H{x}V{y + 5}A5 5 0 0 1 {x + 5} {y}Z" class="{bar}"/>'
      f'<circle cx="{x + 14}" cy="{y + 12}" r="4" class="c-sh"/><circle cx="{x + 27}" cy="{y + 12}" r="4" class="c-sh"/>' + content + '</g>')
win(1, 236, 150, 236, 150, "sv-g1", f'<path d="{R(250, 186, 208, 18, 2)}" class="sv-g2-l"/>')
win(2, 282, 196, 236, 150, "sv-g3", f'<path d="{R(296, 232, 208, 14, 2)}" class="sv-g1-l" opacity=".8"/><path d="M296 262H420M296 276H396" class="s-ink"/>')
win(3, 330, 244, 262, 168, "sv-g1-l", f'<path d="{R(350, 284, 76, 92, 3)}" class="c-k"/><path d="M362 362L384 330L398 346L412 326L420 362Z" class="c-kl"/>'
    '<path id="sa-t1" d="M446 296H566" class="s-ink"/><path id="sa-t2" d="M446 314H552" class="s-ink"/><path id="sa-t3" d="M446 332H560" class="s-ink"/><path id="sa-t4" d="M446 350H520" class="s-ink"/>'
    f'<path d="{R(446, 370, 70, 18, 9)}" class="sv-g2"/>')
# аватар (графітовий восьмикутник)
def octa(cx, cy, r):
    return [(cx + r * math.cos(math.radians(22.5 + 45 * i)), cy + r * math.sin(math.radians(22.5 + 45 * i))) for i in range(8)]
S.shadow(P(octa(214, 452, 54)), 8, 14)
w('<g transform="translate(0 0)"><g id="sa-av">')
S.ext(P(octa(214, 452, 54)), "c-k", "c-ks", dep=9, steps=3)
w(f'<path d="{P(octa(214, 452, 44))}" class="c-kl" opacity=".6"/>')
S.defs.append(f'<clipPath id="sa-avc"><path d="{P(octa(214, 452, 44))}"/></clipPath>')
w(f'<g clip-path="url(#sa-avc)"><circle cx="214" cy="434" r="16" class="c-sh"/><path d="M178 500C180 470 196 458 214 458C232 458 248 470 250 500Z" class="c-sh"/></g>')
w('</g></g>')
# замок: дужка (рухається) + корпус з двох граней
LX, LY = 594, 446
w(f'<g transform="translate(0 0)"><g id="sa-lock">')
w(f'<g id="sa-shk"><path d="M{LX - 22} {LY + 4}V{LY - 30}A22 22 0 0 1 {LX + 22} {LY - 30}V{LY + 4}" class="s-k" stroke-width="10" stroke-linecap="butt"/></g>')
S.shadow(R(LX - 40, LY - 4, 80, 68, 6), 8, 14)
w(f'<path d="{R(LX - 40, LY + 4, 80, 68, 6)}" class="sv-g1-s"/>')
w(f'<path d="{R(LX - 40, LY - 4, 80, 68, 6)}" class="sv-g1"/><path d="M{LX - 34} {LY - 4}H{LX + 34}A6 6 0 0 1 {LX + 40} {LY + 2}V{LY + 6}L{LX - 36} {LY + 64}A6 6 0 0 1 {LX - 40} {LY + 58}V{LY + 2}A6 6 0 0 1 {LX - 34} {LY - 4}Z" class="sv-g2"/>')
w(f'<circle cx="{LX}" cy="{LY + 24}" r="7" class="c-k"/><path d="M{LX - 3} {LY + 26}H{LX + 3}L{LX + 2} {LY + 42}H{LX - 2}Z" class="c-k"/>')
w('</g></g>')
# кристали (пірамідки з двох граней), кружляють
def crystal(i, cx, cy, s, a="sv-g2-l", b="sv-g1"):
    w(f'<g transform="translate({cx} {cy})"><g id="sa-k{i}">'
      f'<path d="{P([(-s, s * 0.6), (0, -s * 0.9), (0, s * 0.85)])}" class="{a}"/><path d="{P([(0, s * 0.85), (0, -s * 0.9), (s, s * 0.6)])}" class="{b}"/>'
      f'<path d="M{-s} {s * .6}L0 {s * .85}L{s} {s * .6}" class="s-line" stroke-width="1"/></g></g>')
    S.shadow(f'M{cx - s} {cy + s}H{cx + s}L{cx} {cy + s * 1.2}Z', 4, 6)
crystal(1, 132, 512, 22); crystal(2, 304, 530, 16, "sv-g2", "sv-g3"); crystal(3, 470, 518, 20)
crystal(4, 690, 508, 15, "sv-g2", "sv-g3"); crystal(5, 676, 210, 13); crystal(6, 140, 214, 12, "sv-g2", "sv-g3")
sys.stdout.write(S.out())
