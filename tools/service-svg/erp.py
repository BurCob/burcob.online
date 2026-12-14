# «ERP та внутрішній облік»: шафа-архів із трьома шухлядами (косокутна проєкція) і документ зі звітом.
# Анімація (svgErp): шухляда висувається (грані шухляди перераховуються від глибини s), з неї виїжджає документ,
# на ньому дорисовується графік, ростуть стовпчики й пиріг; у циклі висувається інша шухляда.
import sys, math
from common import Scene, R, P, C, f
S = Scene("er", "erp", "150 88 600 450"); w = S.w
FX, FY, FW, FH = 262, 150, 220, 322
DX, DY = 54, -36
S.shadow(P([(FX, FY), (FX + FW + DX, FY + DY), (FX + FW + DX, FY + FH + DY), (FX + FW, FY + FH), (FX, FY + FH)]), 14, 24)
# корпус: верх, бік, фасад із прорізами
w(f'<path d="{P([(FX, FY), (FX + FW, FY), (FX + FW + DX, FY + DY), (FX + DX, FY + DY)])}" class="sv-g1-l"/>')
w(f'<path d="{P([(FX + FW, FY), (FX + FW + DX, FY + DY), (FX + FW + DX, FY + FH + DY), (FX + FW, FY + FH)])}" class="sv-g1-s"/>')
OP = [(FX + 16, FY + 18 + i * 100, FW - 32, 86) for i in range(3)]
front = R(FX, FY, FW, FH) + "".join(R(x, y, ww, hh) for x, y, ww, hh in OP)
# порожнини (видно, коли шухляда висунута)
for x, y, ww, hh in OP:
    w(f'<path d="{R(x, y, ww, hh)}" class="c-ks"/><path d="{P([(x, y), (x + ww, y), (x + ww - 10, y + 10), (x + 10, y + 10)])}" class="c-k"/>')
w(f'<path d="{front}" class="sv-g1" fill-rule="evenodd"/>')
w(f'<path d="{R(FX, FY + FH - 10, FW, 10)}" class="sv-g1-s" opacity=".6"/>')
# шухляди: фасад (зсувається), верх із паперами і бік — шляхи задає JS від глибини s (у спокої порожні)
cols = [("sv-g3", "sv-g3-s", "c-sh"), ("sv-g2", "sv-g2-s", "c-sh"), ("c-shf", "c-she", "sv-g1")]
# тінь шухляди падає лише на фасад корпусу (не «висить» у повітрі збоку)
w(f'<clipPath id="er-fc"><path d="{R(FX, FY, FW, FH)}"/></clipPath>')
# v176: шухляди виводимо знизу вгору (d3, d2, d1): висунута верхня шухляда лягає ПОВЕРХ фасадів нижчих,
# а не ховається під ними; data-shadow — тінь висунутої шухляди на фасад під нею (шлях і прозорість задає JS)
for i, ((x, y, ww, hh), (fc, sc, hc)) in reversed(list(enumerate(zip(OP, cols)))):
    w(f'<g id="er-d{i + 1}" data-op="{x} {y} {ww} {hh}">')
    w(f'<path data-shadow d="M0 0" class="sv-ds" opacity="0" clip-path="url(#er-fc)"/><path data-side d="M0 0" class="{sc}"/><path data-top d="M0 0" class="c-shf"/><path data-paper d="M0 0" class="s-line" stroke-width="2"/>')
    w(f'<g data-front><path d="{R(x, y, ww, hh)}" class="{fc}"/><path d="{R(x, y, ww, 6)}" class="{sc}" opacity=".5"/>'
      f'<path d="{R(x + ww / 2 - 26, y + hh / 2 - 6, 52, 12, 4)}" class="{sc}" transform="translate(0 4)"/><path d="{R(x + ww / 2 - 26, y + hh / 2 - 6, 52, 12, 4)}" class="{hc}"/></g>')
    w('</g>')
# документ зі звітом (локальні координати 0..156 × 0..206; нахил задає обгортка)
w(f'<g transform="translate(474 292) rotate(-6)"><g id="er-doc">')
w(f'<path d="{R(0, 0, 156, 206, 3)}" class="sv-g1-s" opacity=".25" transform="translate(9 12)"/>')
w(f'<path d="{R(0, 0, 156, 206, 3)}" class="c-she" transform="translate(5 5)"/><path d="{R(0, 0, 156, 206, 3)}" class="c-sh"/>')
w(f'<path d="M22 24V176M22 176H90" class="s-k" stroke-width="2.4"/>')
w(''.join(f'<path d="M28 {34 + i * 18}H{68 + (i * 13) % 22}" class="s-ink"/>' for i in range(8)))
w(f'<path id="er-line" d="M28 160L44 138L58 146L72 112L86 120" class="s-t1" stroke-width="3.2" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>')
PX, PY, PR = 118, 48, 24
w(f'<circle cx="{PX}" cy="{PY + 4}" r="{PR}" class="sv-g1-s"/><circle cx="{PX}" cy="{PY}" r="{PR}" class="c-shf"/>')
acc = 0
for i, (fr, c) in enumerate([(0.55, "s-t1"), (0.27, "s-t2"), (0.18, "s-t3")]):
    w(f'<circle id="er-p{i + 1}" cx="{PX}" cy="{PY}" r="{PR / 2}" class="{c}" stroke-width="{PR}" stroke-linecap="butt" pathLength="1" '
      f'stroke-dasharray="{fr - 0.006:.3f} 1" data-da="{fr - 0.006:.3f} 1" stroke-dashoffset="{-acc:.3f}" transform="rotate(-90 {PX} {PY})"/>')
    acc += fr
w(f'<path d="{R(96, 182, 50, 6, 2)}" class="c-k"/>')
for i, (x, h, c) in enumerate([(100, 34, "sv-g1"), (114, 52, "sv-g3"), (128, 70, "sv-g2")]):
    w(f'<path id="er-bar{i + 1}" d="{R(x, 182 - h, 11, h)}" class="{c}"/>')
w('</g></g>')
sys.stdout.write(S.out())
