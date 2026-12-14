# «Сайти та верстка»: паперове вікно сайту — шапка, герой із горами й сонцем, три картки, кнопка й курсор.
# Анімація (scenes.js → svgSites): блоки складаються й розгортаються з паперу, гори «збираються» знизу, сонце сходить,
# курсор під'їжджає і натискає кнопку; далі — спокійний цикл «наведення на картку → клік».
import sys
from common import Scene, R, P, C, f
S = Scene("si", "sites", "82 57 640 480"); w = S.w
SX, SY, SW, SH = 170, 104, 460, 372
# тіні
S.shadow(R(SX, SY, SW, SH + 12, 8), 12, 22)
S.shadow(R(470, 432, 134, 40, 6), 6, 12)
# аркуш-вікно
S.ext(R(SX, SY, SW, SH, 8), "c-sh", "c-she", dep=12)
# шапка вікна (дві грані, згин посередині)
w(f'<path d="{R(SX, SY, SW, 46, 8)}" class="sv-g1"/><path d="{R(SX, SY + 24, SW, 22)}" class="sv-g1"/>')
w(f'<path d="M{SX + 8} {SY}H{SX + SW - 8}A8 8 0 0 1 {SX + SW} {SY + 8}V{SY + 22}H{SX}V{SY + 8}A8 8 0 0 1 {SX + 8} {SY}Z" class="sv-g1-l"/>')
for i, cx in enumerate((196, 214, 232)):
    w(f'<circle cx="{cx}" cy="{SY + 23}" r="5" class="c-sh" opacity=".9"/>')
w(f'<path d="{R(262, SY + 14, 210, 18, 9)}" class="sv-g1-s" opacity=".55"/>')
w(f'<path d="{R(SX, SY + 46, SW, 4)}" class="sv-g1-s" opacity=".35"/>')
# герой: панель, згини паперу, гори, сонце (гори обрізані рамкою героя)
HX, HY, HW, HH = 200, 170, 400, 148
S.defs.append(f'<clipPath id="si-hc"><path d="{R(HX, HY, HW, HH, 4)}"/></clipPath>')
w(f'<g id="si-hero">')
w(f'<path d="{R(HX, HY + 4, HW, HH, 4)}" class="c-she"/><path d="{R(HX, HY, HW, HH, 4)}" class="c-shf"/>')
w(f'<g clip-path="url(#si-hc)">')
w(f'<path d="M{HX} {HY}L{HX + HW} {HY + HH}M{HX + HW} {HY}L{HX} {HY + HH}" class="s-line"/>')
w(f'<g id="si-sun"><circle cx="540" cy="214" r="24" class="sv-g2"/><path d="M516 214A24 24 0 0 1 564 214Z" class="sv-g2-l"/></g>')
def mt(i, x0, x1, ax, ay, a, b):
    by = HY + HH
    w(f'<g id="si-m{i}"><path d="{P([(x0, by + 2), (ax, ay), (ax, by + 2)])}" class="{a}"/><path d="{P([(ax, by + 2), (ax, ay), (x1, by + 2)])}" class="{b}"/></g>')
mt(3, 470, 610, 545, 252, "sv-g3-l", "sv-g3")
mt(2, 330, 566, 448, 222, "sv-g2-l", "sv-g2")
mt(1, 206, 440, 322, 196, "sv-g1-l", "sv-g1")
w('</g></g>')
# картки
def card(i, x, kind):
    y, cw, ch = 338, 122, 82
    w(f'<g id="si-c{i}">')
    if kind == 0:
        w(f'<path d="{R(x, y + 5, cw, ch, 4)}" class="c-she"/><path d="{R(x, y, cw, ch, 4)}" class="c-shf"/>')
        w(f'<path d="M{x + 16} {y + 24}H{x + 96}M{x + 16} {y + 38}H{x + 104}M{x + 16} {y + 52}H{x + 84}M{x + 16} {y + 66}H{x + 64}" class="s-ink"/>')
    else:
        w(f'<path d="{R(x, y + 5, cw, ch, 4)}" class="sv-g1-s"/><path d="{R(x, y, cw, ch, 4)}" class="sv-g1"/>')
        w(f'<path d="M{x + 4} {y}H{x + cw - 4}A4 4 0 0 1 {x + cw} {y + 4}V{y + 30}H{x}V{y + 4}A4 4 0 0 1 {x + 4} {y}Z" class="sv-g1-l"/>')
        if kind == 1:
            w(f'<path d="{R(x + 14, y + 12, 18, 16, 2)}" class="sv-g2-l"/>')
            w(f'<path d="{R(x + 14, y + 44, 94, 24, 2)}" class="c-sh"/><path d="M{x + 24} {y + 53}H{x + 92}M{x + 24} {y + 60}H{x + 74}" class="s-ink"/>')
        else:
            w(f'<path d="{R(x + 14, y + 36, 94, 24, 2)}" class="c-sh"/><path d="M{x + 24} {y + 45}H{x + 96}M{x + 24} {y + 52}H{x + 70}" class="s-ink"/>')
    w('</g>')
card(1, 200, 0); card(2, 339, 1); card(3, 478, 2)
# кнопка: товщина нерухома, лицьова грань натискається
BX, BY, BW, BH = 470, 430, 134, 36
w(f'<path d="{R(BX, BY + 7, BW, BH, 6)}" class="sv-g1-s"/>')
w(f'<g id="si-btn"><path d="{R(BX, BY, BW, BH, 6)}" class="sv-g1"/><path d="M{BX + 6} {BY}H{BX + BW - 6}A6 6 0 0 1 {BX + BW} {BY + 6}V{BY + 16}H{BX}V{BY + 6}A6 6 0 0 1 {BX + 6} {BY}Z" class="sv-g1-l"/>'
  f'<path d="M{BX + 22} {BY + 18}H{BX + 78}" class="s-sh" stroke-width="4"/></g>')
# курсор (вістря в точці кліку)
CX, CY = 572, 452
cur = [(0, 0), (0, 36), (9.5, 27.5), (16, 42), (23.5, 38.8), (17, 25), (29, 25)]
w(f'<g transform="translate({CX} {CY})"><g id="si-cur">'
  f'<path d="{P([(x + 4, y + 7) for x, y in cur])}" class="sv-g1-s" opacity=".28"/>'
  f'<path d="{P(cur)}" class="c-sh s-k" stroke-width="2.4"/></g></g>')
sys.stdout.write(S.out())
