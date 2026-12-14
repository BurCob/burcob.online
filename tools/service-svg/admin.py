# «Адмін-панелі»: аркуш-панель із графітовим корінцем і загнутим кутом — таблиця, перемикач, стовпчики, пиріг, конверт, гори.
# Анімація (svgAdmin): рядки таблиці наповнюються, стовпчики ростуть, пиріг дорисовується, перемикач клацає, приходить конверт.
import sys, math
from common import Scene, R, P, C, f
S = Scene("ad", "admin", "103 66 600 450"); w = S.w
X0, Y0, X1, Y1, FO = 212, 92, 626, 486, 58
sheet = [(X0, Y0), (X1 - FO, Y0), (X1, Y0 + FO), (X1, Y1), (X0, Y1)]
S.shadow(P([(x, y + 6) for x, y in sheet]), 12, 22)
S.shadow(R(178, 86, 40, 412, 6), 10, 20)
S.ext(P(sheet), "c-sh", "c-she", dep=11, steps=4)
w(f'<path d="{P([(X1 - FO, Y0), (X1 - FO, Y0 + FO), (X1, Y0 + FO)])}" class="c-shf"/>')
w(f'<path d="{P([(X1 - FO, Y0 + FO), (X1, Y0 + FO), (X1, Y0 + FO + 8)])}" class="c-she" opacity=".7"/>')
# корінець
S.ext(R(178, 86, 40, 412, 6), "c-k", "c-ks", dep=10)
w(f'<path d="{R(186, 86, 10, 412)}" class="c-kl" opacity=".7"/>')
# сітка
w(f'<path d="M372 170V462M500 170V462M240 170H600M240 272H600M240 382H600" class="s-line"/>')
# заголовок
w(f'<path d="{R(240, 124, 112, 30, 4)}" class="sv-g1-s" transform="translate(0 4)"/><path d="{R(240, 120, 112, 30, 4)}" class="sv-g1"/>')
w(f'<path d="{R(372, 130, 70, 10, 5)}" class="c-shf"/>')
# таблиця: рядки (ростуть зліва направо)
for i, (wd, c) in enumerate([(100, "sv-g1"), (72, "sv-g3"), (90, "sv-g1"), (58, "sv-g3")]):
    y = 188 + i * 20
    w(f'<path d="{R(240, y, wd, 11, 3)}" class="{c}" id="ad-r{i + 1}"/>')
# колонка 2: смуги, друга з «повзунком»
w(f'<path d="{R(390, 188, 92, 14, 7)}" class="sv-g2" id="ad-r5"/>')
w(f'<g id="ad-r6"><path d="{R(390, 216, 80, 14, 7)}" class="sv-g2"/><circle cx="470" cy="223" r="9" class="c-shf"/></g>')
w(f'<path d="{R(390, 244, 64, 10, 5)}" class="sv-g2-s" id="ad-r7" opacity=".6"/>')
# конверт (нове повідомлення)
w(f'<g id="ad-env"><path d="{R(522, 186, 78, 54, 3)}" class="sv-g2-s" transform="translate(0 4)"/><path d="{R(522, 186, 78, 54, 3)}" class="sv-g2"/>'
  f'<path d="M522 186L561 218L600 186Z" class="sv-g2-l"/><path d="M522 240L553 212M600 240L569 212" class="s-line" stroke-width="2"/></g>')
# стовпчики (ростуть від основи)
w(f'<path d="{R(242, 358, 108, 7, 2)}" class="c-k"/>')
for i, (x, h, c, cs) in enumerate([(252, 40, "c-shf", "c-she"), (280, 66, "sv-g1", "sv-g1-s"), (308, 86, "sv-g2", "sv-g2-s")]):
    w(f'<g id="ad-bar{i + 1}"><path d="{R(x, 358 - h, 22, h)}" class="{c}"/><path d="{R(x + 22, 358 - h + 4, 6, h - 4)}" class="{cs}"/></g>')
# перемикач: графітова доріжка + бірюзова «увімкнено» поверх, кругла ручка
w(f'<path d="{R(390, 296, 74, 30, 15)}" class="c-k"/><path d="{R(390, 296, 74, 30, 15)}" class="sv-g1" id="ad-ton"/>')
w(f'<g transform="translate(449 311)"><g id="ad-knob"><circle cy="3" r="12" class="c-ks" opacity=".35"/><circle r="12" class="c-sh"/></g></g>')
w(f'<path d="{R(390, 340, 98, 24, 4)}" class="sv-g1-s" transform="translate(0 4)"/><path d="{R(390, 340, 98, 24, 4)}" class="sv-g1" id="ad-r8"/>')
# пиріг: основа з товщиною + сектори-обведення (дорисовуються)
PX, PY, PR = 550, 320, 42
w(f'<circle cx="{PX}" cy="{PY + 7}" r="{PR}" class="sv-g1-s"/><circle cx="{PX}" cy="{PY}" r="{PR}" class="c-shf"/>')
acc = 0
for i, (fr, c) in enumerate([(0.46, "s-t1"), (0.30, "s-t2"), (0.24, "s-t3")]):
    w(f'<circle id="ad-p{i + 1}" cx="{PX}" cy="{PY}" r="{PR / 2}" class="{c}" stroke-width="{PR}" stroke-linecap="butt" pathLength="1" '
      f'stroke-dasharray="{fr - 0.004:.3f} 1" data-da="{fr - 0.004:.3f} 1" stroke-dashoffset="{-acc:.3f}" transform="rotate(-90 {PX} {PY})"/>')
    acc += fr
w(f'<path d="M{PX} {PY}V{PY - PR}" class="s-sh" stroke-width="2"/>')
# гори внизу (піднімаються з-під лінії)
S.defs.append(f'<clipPath id="adc-m"><path d="{R(236, 380, 260, 82)}"/></clipPath>')
w('<g clip-path="url(#adc-m)">')
for i, (x0, x1, ax, ay, a, b) in enumerate([(380, 486, 433, 420, "sv-g3-l", "sv-g3"), (300, 426, 362, 402, "sv-g2-l", "sv-g2"), (240, 352, 296, 396, "sv-g1-l", "sv-g1")]):
    w(f'<g id="ad-m{3 - i}"><path d="{P([(x0, 462), (ax, ay), (ax, 462)])}" class="{a}"/><path d="{P([(ax, 462), (ax, ay), (x1, 462)])}" class="{b}"/></g>')
w('</g><path d="M236 461H496" class="s-line" stroke-width="2"/>')
# картка-сповіщення праворуч унизу
w(f'<path d="{R(520, 404, 80, 52, 4)}" class="sv-g1-s" transform="translate(0 4)"/><path d="{R(520, 404, 80, 52, 4)}" class="sv-g1"/>')
w(f'<path d="M533 420H586M533 432H574M533 444H560" class="s-sh" stroke-width="3"/>')
sys.stdout.write(S.out())
