# Орігамі-боривітер (самець) для hero burcob: модель, риг, кліпи -> GLB.
# Запуск (headless):
#   blender -b --factory-startup -P tools/kestrel/build_kestrel.py -- \
#       --glb tools/kestrel/out/kestrel-raw.glb [--render out.png --view perch|flight|poster]
# Система координат моделі (Blender): X — уперед (дзьоб), Y — ліве крило, Z — спина.
# Тіло в bind-позі горизонтальне (як у польоті); голова й лапки — у позі «сидить»
# для тіла, нахиленого на PB. Складені крила — shape key «fold».
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, Quaternion

ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def opt(name, default=None):
    if name in ARGV:
        i = ARGV.index(name)
        return ARGV[i + 1] if i + 1 < len(ARGV) else True
    return default

PB = 0.72                      # нахил тіла, коли птах сидить (як PERCH_PITCH у hero3d)
rnd = random.Random(11)

def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

C = {k: lin(v) for k, v in dict(
    slate="#62728b", slateD="#4f5d73", slateL="#7f8da2", slateTop="#5a6981",
    mous="#3d4656", cream="#ece3d5", creamS="#ded5c7", creamG="#d0c8bb", buff="#e8dccb", buffD="#d8c9b4",
    ruf="#c27a55", ruf2="#b46d4a", rufL="#cd8763", rufD="#a5603f", spot="#3a3330",
    prim="#56677f", primL="#6a7a92", sec="#5d6c82", pcov="#4f5e75",
    under="#c9c2b8", underC="#e8dfd2",
    tail="#64748c", tailU="#9aa5b4", band="#55647a", tip="#efe8dc",
    beak="#7d8694", beakD="#33363d", cere="#e9c76a", ring="#dba63c", eye="#141213",
    glint="#fffaf0", leg="#e8b03b", talon="#2a2522", lid="#6f7c8f").items()}

def jit(col, j=0.012):
    k = 1 + (rnd.random() - 0.5) * 2 * j
    return tuple(min(1, c * k) for c in col)

# ---------------- накопичувач геометрії ----------------
VP, VF, VW, VC, VT = [], [], [], [], []
TAG = ["body"]   # body | feather | panel — для запікання AO      # позиція, позиція fold, ваги, колір (на вершину)

def W(*pairs):
    if len(pairs) == 1 and isinstance(pairs[0], str):
        return ((pairs[0], 1.0),)
    return tuple(pairs)

def tri(a, b, c, col, w, fa=None, fb=None, fc=None, n=None, j=0.012):
    """a,b,c — Vector; w — ваги (спільні) або список із 3; n — бажана нормаль."""
    ws = w if isinstance(w, list) else [w, w, w]
    fs = [fa if fa is not None else a, fb if fb is not None else b, fc if fc is not None else c]
    ps = [a, b, c]
    if n is not None and (b - a).cross(c - a).dot(n) < 0:
        ps = [a, c, b]; fs = [fs[0], fs[2], fs[1]]; ws = [ws[0], ws[2], ws[1]]
    if (ps[1] - ps[0]).cross(ps[2] - ps[0]).length < 1e-9:
        return
    cc = jit(col, j)
    for p, f, ww in zip(ps, fs, ws):
        VP.append(p.copy()); VF.append(f.copy()); VW.append(ww); VC.append(cc); VT.append(TAG[0])

def mirror_all(start):
    """Дзеркалить вершини [start:] в -Y (L->R) і додає як нові трикутники."""
    end = len(VP)
    for i in range(start, end, 3):
        idx = [i, i + 2, i + 1]
        for k in idx:
            p = VP[k]; f = VF[k]
            VP.append(Vector((p.x, -p.y, p.z))); VF.append(Vector((f.x, -f.y, f.z)))
            VW.append(tuple((b.replace(".L", ".R") if b.endswith(".L") else b.replace("L", "R", 1) if b.startswith("tL") else b, w) for b, w in VW[k]))
            VC.append(VC[k]); VT.append(VT[k])

def rotY(a):
    return Matrix.Rotation(a, 3, "Y")
R_WB = rotY(PB)        # світ «сидить» -> тіло
R_BW = rotY(-PB)       # тіло -> світ «сидить»

# ---------------- тіло + шия + голова + дзьоб: один лофт ----------------
N = 10
def ring_pts(center, R, ry, top, bot, cz, phase, sq=0.82):
    pts = []
    for j in range(N):
        th = math.pi / 2 - 2 * math.pi * (j + phase) / N
        c, s = math.cos(th), math.sin(th)
        y = ry * math.copysign(abs(c) ** sq, c)
        z = cz + (top if s > 0 else bot) * math.copysign(abs(s) ** 0.95, s)
        pts.append(center + R @ Vector((0, y, z)))
    return pts

BODY = [  # x, cz, ry, top, bot
    (-0.60, 0.035, 0.08, 0.05, 0.05),
    (-0.47, 0.03, 0.15, 0.12, 0.12),
    (-0.29, 0.01, 0.22, 0.16, 0.215),
    (-0.07, -0.01, 0.255, 0.175, 0.305),
    (0.15, 0.0, 0.27, 0.18, 0.345),
    (0.35, 0.03, 0.245, 0.17, 0.315),
    (0.49, 0.075, 0.18, 0.145, 0.215),
]
def body_at(x):
    if x <= BODY[0][0]: return BODY[0]
    for a, b in zip(BODY, BODY[1:]):
        if a[0] <= x <= b[0]:
            t = (x - a[0]) / (b[0] - a[0])
            return tuple(a[i] + (b[i] - a[i]) * t for i in range(5))
    return BODY[-1]

N0 = Vector((0.49, 0, 0.075))
HK = 0.98                                   # додатковий масштаб голови (v4)
HCw = R_BW @ N0 + Vector((-0.04, 0, 0.165))    # центр голови у світі «сидить»
HC = R_WB @ HCw                              # ... у тілі
RH = R_WB                                    # осі голови в тілі (голова рівна, коли сидить)
HS = 1.2 * HK
HEAD_SQ = 0.8                               # голова кругліша (1.0 — еліпс)
HEAD = [tuple(v * HS for v in r) for r in [  # hx, cz, ry, top, bot
    (-0.15, 0.01, 0.098, 0.118, 0.105),
    (-0.07, 0.012, 0.125, 0.15, 0.13),
    (0.025, 0.0, 0.12, 0.136, 0.125),
    (0.1, -0.012, 0.094, 0.1, 0.1),
    (0.158, -0.02, 0.062, 0.068, 0.066),
]]
BEAK = [tuple(v * HS for v in r) for r in [
    (0.172, -0.02, 0.048, 0.054, 0.048),
    (0.198, -0.03, 0.036, 0.04, 0.032),
    (0.218, -0.048, 0.023, 0.025, 0.02),
    (0.226, -0.074, 0.011, 0.013, 0.01),
]]
BEAK_TIP_H = Vector((0.222, 0, -0.106)) * HS

def head_at(hx):
    rows = HEAD
    if hx <= rows[0][0]: return rows[0]
    for a, b in zip(rows, rows[1:]):
        if a[0] <= hx <= b[0]:
            t = (hx - a[0]) / (b[0] - a[0])
            return tuple(a[i] + (b[i] - a[i]) * t for i in range(5))
    return rows[-1]

def H2B(p):
    return HC + RH @ p

rings = []   # (pts, kind, weights-fn)
for i, (x, cz, ry, top, bot) in enumerate(BODY):
    rings.append((ring_pts(Vector((x, 0, 0)), Matrix.Identity(3), ry, top, bot, cz, (i % 2) * 0.5), "body"))
# шия: 2 проміжні кільця між тілом і потилицею
hb = HEAD[0]
for k, t in enumerate((0.36, 0.7)):
    q = Quaternion().slerp(RH.to_quaternion(), t)
    Rm = q.to_matrix()
    c0 = N0 + Vector((0.06, 0, 0)); c1 = H2B(Vector((hb[0] - 0.02, 0, 0)))
    cen = c0.lerp(c1, t) + Vector((0, 0, 0.012 * math.sin(t * math.pi)))
    ry = 0.17 + (hb[2] - 0.17) * t - 0.012 * math.sin(t * math.pi)
    top = 0.14 + (hb[3] - 0.14) * t
    bot = 0.19 + (hb[4] - 0.19) * t - 0.01
    rings.append((ring_pts(cen, Rm, ry, top, bot, 0.0, ((len(rings)) % 2) * 0.5), "neck%d" % k))
for (hx, cz, ry, top, bot) in HEAD:
    rings.append((ring_pts(HC + RH @ Vector((hx, 0, 0)), RH, ry, top, bot, cz, (len(rings) % 2) * 0.5, HEAD_SQ), "head"))
for (hx, cz, ry, top, bot) in BEAK:
    rings.append((ring_pts(HC + RH @ Vector((hx, 0, 0)), RH, ry, top, bot, cz, (len(rings) % 2) * 0.5), "beak"))

def ring_w(kind, p):
    if kind == "body":
        # груди дихають
        x = p.x
        ch = max(0.0, min(1.0, (x + 0.15) / 0.35)) * (1.0 if p.z < 0.02 else 0.3)
        return W(("body", 1 - 0.6 * ch), ("chest", 0.6 * ch)) if ch > 0.01 else W("body")
    if kind == "neck0": return W(("body", 0.45), ("neck", 0.55))
    if kind == "neck1": return W(("neck", 0.6), ("head", 0.4))
    return W("head")

def to_head(p):
    return (RH.transposed() @ (p - HC)) / HK

def loft_color(kind_a, kind_b, cen, zn, ia):
    if kind_b == "beak" or kind_a == "beak":
        h = to_head(cen)
        if kind_a == "head":
            return C["cere"]
        if h.x > 0.232: return C["beakD"]
        if h.z < -0.045 + (h.x - 0.19) * -0.2 and zn < -0.3: return C["creamS"]
        return C["beak"]
    if kind_a.startswith("head") or kind_a.startswith("neck") or kind_b.startswith("head") or kind_b.startswith("neck"):
        h = to_head(cen)
        # корона/потилиця — сизі; горло, щоки — кремові
        lim = 0.045 - 0.3 * max(0.0, h.x - 0.1) - 1.5 * max(0.0, 0.03 - h.x)
        if kind_a.startswith("neck") and not kind_b.startswith("head"):
            return C["slate"] if zn > -0.15 else C["cream"]
        if h.z > lim + 0.01:
            return C["slateTop"] if h.z > 0.1 else C["slate"]
        return C["cream"] if abs(h.y) < 0.09 or h.z < -0.06 else C["creamS"]
    # тіло
    x = cen.x
    if zn > 0.42:
        if x > 0.38 or x < -0.33: return C["slate"]
        return C["ruf"] if ia % 2 else C["ruf2"]
    if zn > 0.1:
        if x > 0.3 and zn > 0.25: return C["slate"]
        return C["buff"] if x > -0.4 else C["slateL"]
    return C["cream"] if abs(cen.y) < 0.13 else C["creamS"]

def zn_of(kind, p):
    if kind in ("head", "beak") or kind.startswith("neck"):
        h = to_head(p)
        return h.z / 0.15
    _, cz, ry, top, bot = body_at(p.x)
    return (p.z - cz) / (top if p.z > cz else bot)

for i in range(len(rings) - 1):
    A, ka = rings[i]; B, kb = rings[i + 1]
    for j in range(N):
        a0, a1 = A[j], A[(j + 1) % N]
        b0, b1 = B[j], B[(j + 1) % N]
        odd = i % 2
        tris = [(a0, a1, b0), (a1, b1, b0)] if odd else [(a0, a1, b1), (a0, b1, b0)]
        for (p, q, r) in tris:
            cen = (p + q + r) / 3
            axis_c = Vector((cen.x, 0, 0)) if ka == "body" and kb == "body" else None
            col = loft_color(ka, kb, cen, zn_of(ka if ka != "body" else kb, cen), j + i)
            wts = [ring_w(ka if v in (a0, a1) else kb, v) for v in (p, q, r)]
            # нормаль назовні (від осі)
            if ka == "body" and kb == "body":
                _, cz, *_ = body_at(cen.x)
                nrm = cen - Vector((cen.x, 0, cz))
            else:
                hc = to_head(cen); nrm = RH @ Vector((0, hc.y, hc.z - 0.0)) if kb != "body" else cen - N0
            tri(p, q, r, col, wts, n=nrm)
# хвостова «пробка» та кінчик дзьоба
A, _ = rings[0]
tip = Vector((-0.63, 0, 0.035))
for j in range(N):
    tri(A[j], A[(j + 1) % N], tip, C["slate"] if A[j].z > 0.04 else C["cream"], W("body"), n=Vector((-1, 0, 0)))
A, _ = rings[-1]
bt = H2B(BEAK_TIP_H)
for j in range(N):
    tri(A[j], A[(j + 1) % N], bt, C["beak"] if j % 3 else C["beakD"], W("head"), n=(A[j] + A[(j + 1) % N]) / 2 - H2B(Vector((0.25, 0, -0.04)) * HK))

# ---------------- поверхневі накладки ----------------
def body_surf(x, th, off=0.008):
    _, cz, ry, top, bot = body_at(x)
    c, s = math.cos(th), math.sin(th)
    y = ry * math.copysign(abs(c) ** 0.82, c); z = cz + (top if s > 0 else bot) * math.copysign(abs(s) ** 0.95, s)
    p = Vector((x, y, z)); n = Vector((0, y, z - cz)).normalized()
    return p + n * off, n

def head_surf(hx, th, off=0.008):
    hx *= HK; off *= HK
    _, cz, ry, top, bot = head_at(hx)
    c, s = math.cos(th), math.sin(th)
    y = ry * math.copysign(abs(c) ** HEAD_SQ, c); z = cz + (top if s > 0 else bot) * math.copysign(abs(s) ** 0.95, s)
    p = Vector((hx, y, z)); n = Vector((0, y, z - cz)).normalized()
    return H2B(p + n * off), RH @ n

def diamond(c, n, u, su, sv, col, w):
    u = (u - n * u.dot(n)).normalized(); v = n.cross(u)
    p = [c + u * su, c + v * sv, c - u * su * 0.8, c - v * sv]
    tri(p[0], p[1], p[2], col, w, n=n, j=0.02); tri(p[0], p[2], p[3], col, w, n=n, j=0.02)

def teardrop(c, n, u, s, col, w):
    u = (u - n * u.dot(n)).normalized(); v = n.cross(u)
    p = [c + u * s * 1.7, c + v * s * 0.75, c - u * s * 0.55 + v * s * 0.45, c - u * s * 0.55 - v * s * 0.45, c - v * s * 0.75]
    for i in range(1, 4):
        tri(p[0], p[i], p[i + 1], col, w, n=n, j=0.0)
# (старі дрібні цятки на лофті прибрано у v4 — тепер вони на щитку)
# ---------------- «щиток» грудей (v4): кілька великих кремових площин поверх лофту ----------------
SH_X = [0.47, 0.16, -0.14, -0.38]
SH_TH = [-6, -24, -40, -56, -72, -90, -108, -124, -140, -156, -174]
SH_OFF = [[0.012] * len(SH_TH) for _ in SH_X]
def _sh_grid():
    G = []
    for i, x in enumerate(SH_X):
        row = []
        for j, td in enumerate(SH_TH):
            pnt, nn = body_surf(x, math.radians(td), 0.0)
            row.append((pnt, nn))
        G.append(row)
    return G
SHB = _sh_grid()
def _sh_pts():
    return [[SHB[i][j][0] + SHB[i][j][1] * SH_OFF[i][j] for j in range(len(SH_TH))] for i in range(len(SH_X))]
def _sh_tris():
    out = []
    for i in range(len(SH_X) - 1):
        for j in range(len(SH_TH) - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            out += [(q[0], q[1], q[2]), (q[0], q[2], q[3])] if (i + j) % 2 == 0 else [(q[0], q[1], q[3]), (q[1], q[2], q[3])]
    return out
# піднімаємо вершини, щоб тіло не проступало крізь великі площини
for _ in range(6):
    P_ = _sh_pts()
    for t3 in _sh_tris():
        cen = sum((P_[i][j] for (i, j) in t3), Vector()) / 3
        thc = sum(SH_TH[j] for (i, j) in t3) / 3
        sp, sn = body_surf(cen.x, math.radians(thc), 0.0)
        d = (cen - sp).dot(sn)
        if d < 0.006:
            for (i, j) in t3:
                SH_OFF[i][j] += (0.006 - d) * 0.7
for j in range(len(SH_TH)):
    SH_OFF[0][j] = min(SH_OFF[0][j], 0.008)
P_ = _sh_pts()
SH_COLS = [C["cream"], C["creamS"], C["cream"], C["cream"], C["creamS"]]
for k, t3 in enumerate(_sh_tris()):
    ps = [P_[i][j] for (i, j) in t3]
    cen = sum(ps, Vector()) / 3
    _, cz, *_ = body_at(cen.x)
    jj = min(j for (i, j) in t3); par = (k % 2)
    col = [C["cream"], C["creamS"], C["creamG"], C["cream"], C["creamS"]][(jj * 2 + par) % 5]
    tri(ps[0], ps[1], ps[2], col, [ring_w("body", p) for p in ps], n=cen - Vector((cen.x, 0, cz)), j=0.0)
# дрібні темні краплі на щитку
for k, t3 in enumerate(_sh_tris()):
    if k % 4 != 1 and k % 7 != 3: continue
    ps = [P_[i][j] for (i, j) in t3]
    cen = sum(ps, Vector()) / 3
    if cen.x > 0.4: continue
    nn = (ps[1] - ps[0]).cross(ps[2] - ps[0]).normalized()
    _, cz, *_ = body_at(cen.x)
    if nn.dot(cen - Vector((cen.x, 0, cz))) < 0: nn = -nn
    teardrop(cen + nn * 0.003, nn, Vector((1, 0, 0)), 0.016, C["spot"], ring_w("body", cen))

# цятки на рудій спині (видно між крилами в польоті)
for x in (0.18, -0.08):
    for thd in (72, 108):
        p, n = body_surf(x + (0.08 if thd > 90 else 0), math.radians(thd), 0.007)
        diamond(p, n, Vector((1, 0, 0)), 0.03, 0.022, C["spot"], W("body"))

# голова: око, кільце, брова, «вуса», чубчик — для лівого боку, потім дзеркало
start_head = len(VP)
EYE_HX, EYE_TH = 0.052, math.radians(14)
ec, en = head_surf(EYE_HX, EYE_TH, 0.004)
eu = (RH @ Vector((1, 0, 0))); eu = (eu - en * eu.dot(en)).normalized(); ev = en.cross(eu)
def disc(c, r, k=8, rot=0.0):
    return [c + (eu * math.cos(rot + 2 * math.pi * i / k) + ev * math.sin(rot + 2 * math.pi * i / k)) * r for i in range(k)]
# кільце навколо ока (жовте)
outer = disc(ec + en * 0.006 * HK, 0.041 * HK, 10); inner = disc(ec + en * 0.009 * HK, 0.035 * HK, 10)
for i in range(10):
    a, b = outer[i], outer[(i + 1) % 10]; c_, d = inner[i], inner[(i + 1) % 10]
    tri(a, b, d, C["ring"], W("head"), n=en); tri(a, d, c_, C["ring"], W("head"), n=en)
# око — темний гранований купол
apex = ec + (en * 0.028 + eu * 0.004) * HK
ring_e = disc(ec + en * 0.009 * HK, 0.036 * HK, 9)
for i in range(9):
    tri(ring_e[i], ring_e[(i + 1) % 9], apex, C["eye"], W("head"), n=en, j=0.01)
g0 = ec + (en * 0.034 + eu * 0.013 + ev * 0.018) * HK
tri(g0, g0 + (eu * 0.012 + ev * 0.004) * HK, g0 + (ev * 0.013 - eu * 0.002) * HK, C["glint"], W("head"), n=en, j=0)
# повіка для моргання: стиснута в 30 разів, кістка lid.L розтягує її
LID_S = 1 / 30.0
lid_c = ec + en * 0.035 * HK
lid = disc(lid_c, 0.04 * HK, 9, 0.2)
for i in range(9):
    a = lid_c + (lid[i] - lid_c) * LID_S; b = lid_c + (lid[(i + 1) % 9] - lid_c) * LID_S
    tri(a, b, lid_c + en * 0.004 * LID_S, C["lid"], W("lid.L"), n=en)
EYE_C = ec.copy(); LID_C = lid_c.copy()
# брова — кутаста «козирка» над оком
b1, _ = head_surf(0.115, math.radians(30), 0.012)
b2, _ = head_surf(0.0, math.radians(40), 0.012)
b3, bn = head_surf(0.055, math.radians(36), 0.03)
b4, _ = head_surf(0.06, math.radians(26), 0.016)
# (брову прибрано у v4 — стирчала окремим трикутником)
# темна смужка за оком
# (прибрано у v4)
# «вуса» — темна смуга з-під ока донизу
M = [(0.085, -14, 0.03, -14), (0.08, -34, 0.032, -36), (0.07, -56, 0.038, -58), (0.062, -78, 0.046, -80)]
mp = []
for (hx1, t1, hx2, t2) in M:
    a, n1 = head_surf(hx1, math.radians(t1), 0.007); b, _ = head_surf(hx2, math.radians(t2), 0.007)
    mp.append((a, b, n1))
for (a, b, n1), (c_, d, _) in zip(mp, mp[1:]):
    tri(a, b, d, C["mous"], W("head"), n=n1); tri(a, d, c_, C["mous"], W("head"), n=n1)
mirror_all(start_head)
# чубчик на потилиці (паперовий загин, як на референсі)
cr0, _ = head_surf(0.01, math.radians(90), 0.002)
crL, _ = head_surf(-0.11, math.radians(58), 0.002)
crR, _ = head_surf(-0.11, math.radians(122), 0.002)
crA = H2B(Vector((-0.235, 0, 0.19)) * HK)
tri(cr0, crL, crA, C["slateD"], W("head"), n=RH @ Vector((0, 1, 0.3)))
tri(cr0, crA, crR, C["slateTop"], W("head"), n=RH @ Vector((0, -1, 0.3)))
# підборіддя/нижня щелепа
lm = [H2B(Vector(v) * HK) for v in ((0.17, 0.042, -0.06), (0.17, -0.042, -0.06), (0.2, 0, -0.07), (0.15, 0, -0.085))]
tri(lm[0], lm[2], lm[1], C["creamS"], W("head"), n=RH @ Vector((0.2, 0, -1)))
tri(lm[0], lm[1], lm[3], C["cream"], W("head"), n=RH @ Vector((0, 0, -1)))
BEAK_TIP = H2B(BEAK_TIP_H)

# ---------------- пера ----------------
def frame_open(base, ang_deg, z_lift=0.0, dz=0.0):
    a = math.radians(ang_deg)
    u = Vector((-math.cos(a), math.sin(a), dz)).normalized()
    w = Vector((0, 0, 1)); w = (w - u * w.dot(u)).normalized()
    v = w.cross(u)
    return (base + Vector((0, 0, z_lift)), u, v, w)

def wrap_y(x, z):
    """Половина ширини корпусу в точці (x, z) — складене крило лягає поверх."""
    if x < -0.6:
        return max(0.035, 0.07 - (-0.6 - x) * 0.05)
    _, cz, ry, top, bot = body_at(x)
    t = (z - cz) / top if z > cz else (z - cz) / bot
    t = max(-1.0, min(1.0, t))
    return max(0.035, ry * (1 - t * t) ** 0.42)

FOLD_K = 0.35   # складене крило щільніше до тіла (зверху лягає руда панель)
class FoldMap:
    def __init__(s, bx, bz, ang_deg, layer):
        a = math.radians(ang_deg)
        s.b = (bx, bz); s.u = (-math.cos(a), -math.sin(a)); s.v = (-math.sin(a) * -1 * -1, math.cos(a))
        s.v = (-s.u[1] * -1, s.u[0] * -1)  # поворот u на +90° у площині xz -> угору
        s.v = (math.sin(a) * -1, math.cos(a))
        s.layer = layer
    def __call__(s, a, b, c):
        x = s.b[0] + s.u[0] * a + s.v[0] * b
        z = s.b[1] + s.u[1] * a + s.v[1] * b
        y = wrap_y(x, z) + 0.01 + (s.layer + c) * FOLD_K
        return Vector((x, y, z))

def feather(fo, fm, L, Wd, rows, h, w, cols, ucols, spots=(), thick=0.004):
    """fo — відкрита рамка (base,u,v,w); fm — FoldMap; rows — (t, half-width frac);
    cols/ucols — кольори сегментів зверху/знизу; spots — (t, size)."""
    base, u, v, wv = fo
    def P(a, b, c):
        return base + u * a + v * b + wv * c
    R = []
    for (t, hw) in rows:
        a = t * L; hb = hw * Wd / 2
        R.append(((a, hb, 0.0), (a, 0.0, h * Wd * (1 if hw > 0 else 0.3)), (a, -hb, 0.0)))
    for s in range(len(R) - 1):
        r0, r1 = R[s], R[s + 1]
        col = cols[min(s, len(cols) - 1)]; ucol = ucols[min(s, len(ucols) - 1)]
        quads = [(r0[0], r0[1], r1[1], r1[0]), (r0[1], r0[2], r1[2], r1[1])]
        for q in quads:
            for (i, j, k) in ((0, 1, 2), (0, 2, 3)):
                A, B, Cc = q[i], q[j], q[k]
                tri(P(*A), P(*B), P(*Cc), col, w, fm(*A), fm(*B), fm(*Cc), n=wv)
                Ad = (A[0], A[1], A[2] - thick); Bd = (B[0], B[1], B[2] - thick); Cd = (Cc[0], Cc[1], Cc[2] - thick)
                tri(P(*Ad), P(*Bd), P(*Cd), ucol, w, fm(*Ad), fm(*Bd), fm(*Cd), n=-wv)
    for (t, sz) in spots:
        a = t * L; hc = h * Wd + 0.0035
        pts = [(a + sz, 0, hc * (1 - sz / L)), (a, sz * 0.75, hc * 0.45), (a - sz * 0.9, 0, hc), (a, -sz * 0.75, hc * 0.45)]
        tri(P(*pts[0]), P(*pts[1]), P(*pts[2]), C["spot"], w, fm(*pts[0]), fm(*pts[1]), fm(*pts[2]), n=wv, j=0.02)
        tri(P(*pts[0]), P(*pts[2]), P(*pts[3]), C["spot"], w, fm(*pts[0]), fm(*pts[2]), fm(*pts[3]), n=wv, j=0.02)

lerpv = lambda a, b, t: a + (b - a) * t
S = Vector((0.24, 0.16, 0.13)); E = Vector((0.12, 0.6, 0.15)); WR = Vector((0.26, 1.08, 0.15)); HN = Vector((0.16, 1.46, 0.14))
BONES_WING = dict(sh=(S, E), fa=(E, WR), hd=(WR, HN))

start_wing = len(VP)
TAG[0] = "feather"
PRIM_L = [0.66, 0.75, 0.85, 0.95, 1.04, 1.1, 1.06]
PRIM_A = [27, 35, 43, 50, 57, 63, 69]
PRIM_ROWS = [(0, 0.45), (0.22, 0.95), (0.62, 0.9), (0.88, 0.5), (1.0, 0.0)]
for k in range(7):
    t = k / 6
    base = lerpv(WR, HN, t)
    fo = frame_open(base, PRIM_A[k], z_lift=-0.004 * k)
    fm = FoldMap(0.16 - 0.06 * k, -0.03 - 0.014 * k, -7 + 2.4 * k, 0.0 + 0.0028 * (6 - k))
    feather(fo, fm, PRIM_L[k], 0.2 - 0.006 * k, PRIM_ROWS, 0.09, W("p%d.L" % (k + 1)),
            [C["prim"], C["prim"], C["primL"], C["prim"]], [C["under"]])
# першорядні покривні (темні)
for k in range(6):
    t = (k + 0.4) / 6
    base = lerpv(WR, HN, t) + Vector((0.07, 0, 0.012))
    ang = PRIM_A[0] + (PRIM_A[-1] - PRIM_A[0]) * t
    fo = frame_open(base, ang, 0.006)
    fm = FoldMap(0.3 - 0.055 * k, -0.02, 3, 0.024 + 0.002 * (5 - k))
    feather(fo, fm, 0.3, 0.11, [(0, 0.5), (0.3, 1.0), (0.8, 0.85), (1.0, 0.15)], 0.08,
            W("hd.L"), [C["pcov"], C["pcov"], C["prim"]], [C["underC"]])
# крильце (alula)
fo = frame_open(WR + Vector((0.07, -0.01, 0.022)), 58, 0.0)
fm = FoldMap(0.42, 0.0, 6, 0.03)
feather(fo, fm, 0.22, 0.06, [(0, 0.5), (0.5, 1.0), (1.0, 0.0)], 0.08, W("hd.L"), [C["pcov"]], [C["underC"]])
# другорядні (8)
for k in range(8):
    t = (k + 0.5) / 8
    base = lerpv(E, WR, t) + Vector((-0.025, 0, -0.002 * k))
    fo = frame_open(base, 4 + 7 * t)
    fm = FoldMap(lerpv(-0.08, 0.28, t), -0.035 + 0.01 * (1 - t), 3, 0.03 + 0.0028 * (7 - k))
    feather(fo, fm, 0.45 - 0.06 * t, 0.135, [(0, 0.5), (0.28, 0.95), (0.82, 0.95), (0.95, 0.65), (1.0, 0.3)], 0.07,
            W("fa.L"), [C["sec"], C["sec"], C["sec"], C["primL"]], [C["under"]])
# третьорядні (руді, на плечі)
for k in range(3):
    t = (k + 0.5) / 3
    base = lerpv(S + Vector((0, 0.08, 0)), E, t) + Vector((-0.03, 0, 0.006 + 0.003 * (2 - k)))
    fo = frame_open(base, 1 + 2 * t)
    fm = FoldMap(-0.02 - 0.07 * (2 - k), -0.03 + 0.016 * (2 - k), 4, 0.06 + 0.004 * (2 - k))
    feather(fo, fm, 0.44 + 0.03 * (1 - t), 0.16, [(0, 0.5), (0.3, 1.0), (0.84, 0.92), (1.0, 0.25)], 0.08,
            W("sh.L"), [C["ruf"], C["ruf2"], C["ruf"]], [C["underC"]], spots=[(0.72, 0.034), (0.4, 0.026)])
# великі покривні (11)
for k in range(11):
    t = (k + 0.5) / 11
    p = lerpv(S + Vector((0, 0.05, 0)), WR, t) if t < 1 else WR
    base = p + Vector((0.05, 0, 0.014 + 0.0015 * (10 - k)))
    bone = "sh.L" if p.y < E.y - 0.02 else "fa.L"
    fo = frame_open(base, 3 + 8 * t, 0.0)
    fm = FoldMap(lerpv(-0.16, 0.34, t), -0.038 + 0.012 * (1 - t), 2.5, 0.08 + 0.0022 * (10 - k))
    gl = 0.27 - 0.12 * t
    feather(fo, fm, gl, 0.115, [(0, 0.5), (0.3, 1.0), (0.85, 0.85), (1.0, 0.2)], 0.08, W(bone),
            [C["ruf"], C["rufL"] if k % 2 else C["ruf"], C["ruf2"]], [C["underC"]],
            spots=[(0.62, 0.03 - 0.008 * t)] if (k % 2 == 0 and t < 0.9) else [])
# середні покривні (10)
for k in range(10):
    t = (k + 0.5) / 10
    p = lerpv(S + Vector((0, 0.04, 0)), WR, t)
    base = p + Vector((0.13, 0, 0.026 + 0.0015 * (9 - k)))
    bone = "sh.L" if p.y < E.y - 0.02 else "fa.L"
    fo = frame_open(base, 4 + 8 * t, 0.0)
    fm = FoldMap(lerpv(-0.1, 0.37, t), 0.025 + 0.006 * (1 - t), 2, 0.11 + 0.002 * (9 - k))
    feather(fo, fm, 0.18 - 0.07 * t, 0.095, [(0, 0.5), (0.35, 1.0), (0.85, 0.8), (1.0, 0.2)], 0.08, W(bone),
            [C["rufL"], C["ruf"]], [C["underC"]], spots=[(0.6, 0.02)] if k % 3 == 1 else [])
# передній край (patagium + дрібні покривні): смуга від плеча до кисті
LE = [Vector((0.47, 0.17, 0.135)), Vector((0.465, 0.38, 0.15)), Vector((0.455, 0.6, 0.158)), Vector((0.46, 0.84, 0.16)), Vector((0.45, 1.08, 0.158))]
ML = [lerpv(S + Vector((0, 0.04, 0)), WR, t) + Vector((0.13, 0, 0.03)) for t in (0.02, 0.22, 0.47, 0.73, 0.98)]
LEf = [Vector((x, wrap_y(x, z) + 0.05, z)) for (x, z) in [(-0.14, 0.16), (0.02, 0.158), (0.16, 0.155), (0.3, 0.145), (0.44, 0.11)]]
MLf = [Vector((x, wrap_y(x, z) + 0.045, z)) for (x, z) in [(-0.12, 0.04), (0.02, 0.042), (0.16, 0.042), (0.28, 0.04), (0.4, 0.025)]]
def le_w(i):
    return [W("sh.L"), W("sh.L"), W(("sh.L", 0.5), ("fa.L", 0.5)), W("fa.L"), W("fa.L")][i]
for i in range(4):
    a, b, c_, d = LE[i], LE[i + 1], ML[i + 1], ML[i]
    af, bf, cf, df = LEf[i], LEf[i + 1], MLf[i + 1], MLf[i]
    lift = Vector((0, 0, 0.012))
    for (p, q, r, pf, qf, rf, ws) in ((a, b, c_, af, bf, cf, [le_w(i), le_w(i + 1), le_w(i + 1)]),
                                         (a, c_, d, af, cf, df, [le_w(i), le_w(i + 1), le_w(i)])):
        tri(p + lift, q + lift, r + lift, C["rufL"] if i % 2 else C["ruf"], ws, pf, qf, rf, n=Vector((0, 0, 1)))
        tri(p, q, r, C["underC"], ws, pf - Vector((0, 0.004, 0)), qf - Vector((0, 0.004, 0)), rf - Vector((0, 0.004, 0)), n=Vector((0, 0, -1)))
# дрібні цятки на передньому краї
for i, (t, s) in enumerate([(0.3, 0.02), (0.55, 0.018), (0.8, 0.02)]):
    p = lerpv(LE[1], ML[3], t) + Vector((0, 0, 0.0145)); pf = lerpv(LEf[1], MLf[3], t) + Vector((0, 0.003, 0))
    pts = [Vector((s, 0, 0)), Vector((0, s * 0.8, 0)), Vector((-s, 0, 0)), Vector((0, -s * 0.8, 0))]
    ptsf = [Vector((s, 0, 0)), Vector((0, 0, s * 0.8)), Vector((-s, 0, 0)), Vector((0, 0, -s * 0.8))]
    ww = W("sh.L") if t < 0.5 else W("fa.L")
    tri(p + pts[0], p + pts[1], p + pts[2], C["spot"], ww, pf + ptsf[0], pf + ptsf[1], pf + ptsf[2], n=Vector((0, 0, 1)))
    tri(p + pts[0], p + pts[2], p + pts[3], C["spot"], ww, pf + ptsf[0], pf + ptsf[2], pf + ptsf[3], n=Vector((0, 0, 1)))
# передній край кисті (темний)
LH = [Vector((0.45, 1.08, 0.158)), Vector((0.37, 1.27, 0.15)), Vector((0.27, 1.46, 0.14))]
MH = [WR + Vector((0.07, 0, 0.02)), lerpv(WR, HN, 0.5) + Vector((0.07, 0, 0.02)), HN + Vector((0.05, 0, 0.018))]
LHf = [Vector((0.44, wrap_y(0.44, -0.02) + 0.03, -0.02)), Vector((0.3, wrap_y(0.3, -0.02) + 0.03, -0.02)), Vector((0.12, wrap_y(0.12, -0.02) + 0.03, -0.02))]
MHf = [Vector((0.42, wrap_y(0.42, -0.035) + 0.028, -0.035)), Vector((0.28, wrap_y(0.28, -0.035) + 0.028, -0.035)), Vector((0.1, wrap_y(0.1, -0.035) + 0.028, -0.035))]
for i in range(2):
    ws = [W("hd.L")] * 3
    tri(LH[i], LH[i + 1], MH[i + 1], C["pcov"], ws, LHf[i], LHf[i + 1], MHf[i + 1], n=Vector((0, 0, 1)))
    tri(LH[i], MH[i + 1], MH[i], C["prim"], ws, LHf[i], MHf[i + 1], MHf[i], n=Vector((0, 0, 1)))
    tri(LH[i], LH[i + 1], MH[i + 1], C["underC"], ws, LHf[i], LHf[i + 1], MHf[i + 1], n=Vector((0, 0, -1)))
    tri(LH[i], MH[i + 1], MH[i], C["underC"], ws, LHf[i], MHf[i + 1], MHf[i], n=Vector((0, 0, -1)))

TAG[0] = "panel"
# ---------------- руда панель крила (v4) ----------------
# Великі паперові площини: у складеному крилі — широкий «щит» на боці, як на референсі;
# у розкритому — лягає поверх покривних (чисті площини замість дрібних пер).
# Сітка (c=0..4 від плеча до кисті / від грудей до хвоста) x (r=0..2).
PC, PR = 5, 3
def _cz(x): return body_at(x)[1]
def _top(x): return body_at(x)[3]
def _bot(x): return body_at(x)[4]
# складене: r=0 — нижній край, r=2 — верхній (уздовж спини); c=4 — гострий кінець біля хвоста
F_X = [[0.36, 0.17, -0.06, -0.3, -0.56],
       [0.45, 0.23, -0.02, -0.28, -0.56],
       [0.4, 0.21, -0.02, -0.27, -0.56]]
F_Z = [[-0.55, -0.7, -0.66, -0.42, 0.0],      # частки bot (униз)
       [-0.05, -0.1, -0.1, -0.08, 0.0],
       [0.78, 0.92, 0.92, 0.75, 0.0]]           # частки top (угору)
F_RIDGE = [[0.0, 0.012, 0.0, 0.01, 0.0], [0.03, 0.045, 0.04, 0.03, 0.0], [0.0, 0.015, 0.0, 0.012, 0.0]]
PANEL_OFF = 0.1
def fold_pt(c, r):
    x = F_X[r][c]; fz = F_Z[r][c]
    z = _cz(x) + (fz * _bot(x) if fz < 0 else fz * _top(x))
    if c == PC - 1: z = _cz(x) + 0.03
    return Vector((x, wrap_y(x, z) + PANEL_OFF + F_RIDGE[r][c], z))
def open_pt(c, r):
    t = c / (PC - 1)
    if c == PC - 1:
        return Vector((0.36, 1.08, 0.17))
    y = 0.2 + (1.08 - 0.2) * t
    lead = Vector((0.47, y, 0.176)); chord = 0.44 - 0.24 * t
    rr = r / (PR - 1)
    return lead + Vector((-chord * rr, 0, -0.1 * rr + 0.018 * math.sin(rr * math.pi)))
def panel_w(c):
    t = c / (PC - 1)
    if t <= 0.3: return W("sh.L")
    if t >= 0.7: return W("fa.L")
    k = (t - 0.3) / 0.4
    return W(("sh.L", 1 - k), ("fa.L", k))
GO = [[open_pt(c, r) for c in range(PC)] for r in range(PR)]
GF = [[fold_pt(c, r) for c in range(PC)] for r in range(PR)]
def _tri_of(cf, rf):
    i = min(PC - 2, max(0, int(cf))); j = min(PR - 2, max(0, int(rf)))
    u, v = cf - i, rf - j
    if (i + j) % 2 == 0:
        if u >= v: return [((i, j), 1 - u), ((i + 1, j), u - v), ((i + 1, j + 1), v)]
        return [((i, j), 1 - v), ((i + 1, j + 1), u), ((i, j + 1), v - u)]
    if u + v <= 1: return [((i, j), 1 - u - v), ((i + 1, j), u), ((i, j + 1), v)]
    return [((i + 1, j), 1 - v), ((i + 1, j + 1), u + v - 1), ((i, j + 1), 1 - u)]
def panel_pt(G, cf, rf, lift, out):
    tw = _tri_of(cf, rf)
    p = sum((G[j][i] * w for ((i, j), w) in tw), Vector())
    a, b, c_ = [G[j][i] for ((i, j), _) in tw]
    n = (b - a).cross(c_ - a)
    if n.length < 1e-9: n = out.copy()
    n.normalize()
    if n.dot(out) < 0: n = -n
    return p + n * lift
PAN_COLS = [C["ruf"], C["rufL"], C["ruf2"], C["ruf"], C["rufL"], C["ruf"], C["ruf2"], C["rufL"]]
for i in range(PC - 1):
    for j in range(PR - 1):
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        tris = [(0, 1, 2), (0, 2, 3)] if (i + j) % 2 == 0 else [(0, 1, 3), (1, 2, 3)]
        for k, t3 in enumerate(tris):
            idx = [q[m] for m in t3]
            po = [GO[jj][ii] for (ii, jj) in idx]; pf = [GF[jj][ii] for (ii, jj) in idx]
            col = PAN_COLS[(i * 2 + j * 3 + k) % len(PAN_COLS)]
            tri(po[0], po[1], po[2], col, [panel_w(ii) for (ii, jj) in idx], pf[0], pf[1], pf[2], n=Vector((0, 0, 1)), j=0.0)
            # виворіт (видно знизу в польоті)
            tri(po[0] - Vector((0, 0, 0.004)), po[1] - Vector((0, 0, 0.004)), po[2] - Vector((0, 0, 0.004)), C["underC"],
                [panel_w(ii) for (ii, jj) in idx], pf[0] - Vector((0, 0.004, 0)), pf[1] - Vector((0, 0.004, 0)), pf[2] - Vector((0, 0.004, 0)), n=Vector((0, 0, -1)), j=0.0)
# темні ромби на панелі (у параметрах сітки)
PAN_SPOTS = [(0.55, 1.15), (1.15, 0.7), (1.35, 1.5), (1.9, 1.05), (2.15, 0.45), (2.45, 1.55), (2.8, 0.95), (3.25, 0.6), (3.35, 1.3), (0.75, 0.45), (1.75, 1.75), (2.95, 1.6)]
for (cf, rf) in PAN_SPOTS:
    sc_ = 1.0 - 0.18 * cf / 4
    dc, dr = 0.15 * sc_, 0.1 * sc_
    pp = [(cf - dc * 1.2, rf), (cf, rf + dr), (cf + dc * 0.8, rf), (cf, rf - dr)]
    po = [panel_pt(GO, a, b, 0.004, Vector((0, 0, 1))) for (a, b) in pp]
    pf = [panel_pt(GF, a, b, 0.004, Vector((0, 1, 0))) for (a, b) in pp]
    ww = panel_w(int(round(cf)))
    tri(po[0], po[1], po[2], C["spot"], ww, pf[0], pf[1], pf[2], n=Vector((0, 0, 1)), j=0.0)
    tri(po[0], po[2], po[3], C["spot"], ww, pf[0], pf[2], pf[3], n=Vector((0, 0, 1)), j=0.0)

# лінії згинів на панелі: тонкі темніші смужки вздовж внутрішніх ребер
def _crease(a, b):
    (c0, r0), (c1, r1) = a, b
    if c1 == PC - 1 and c0 == PC - 1: return
    po = [GO[r0][c0], GO[r1][c1]]; pf = [GF[r0][c0], GF[r1][c1]]
    def strip(P, out, lift):
        d = (P[1] - P[0]); L = d.length
        if L < 1e-6: return None
        side = d.cross(out).normalized() * 0.0035
        t0, t1 = 0.04, 0.96
        A = P[0] + d * t0; B = P[0] + d * t1
        o = out * lift
        return [A - side + o, B - side + o, B + side + o, A + side + o]
    so = strip(po, Vector((0, 0, 1)), 0.0022); sf = strip(pf, Vector((0, 1, 0)), 0.0022)
    if not so or not sf: return
    ww = [panel_w(c0), panel_w(c1), panel_w(c1), panel_w(c0)]
    tri(so[0], so[1], so[2], C["rufD"], [ww[0], ww[1], ww[2]], sf[0], sf[1], sf[2], n=Vector((0, 0, 1)), j=0.0)
    tri(so[0], so[2], so[3], C["rufD"], [ww[0], ww[2], ww[3]], sf[0], sf[2], sf[3], n=Vector((0, 0, 1)), j=0.0)
_edges = set()
for i in range(PC - 1):
    for j in range(PR - 1):
        if (i + j) % 2 == 0: _edges.add(((i, j), (i + 1, j + 1)))
        else: _edges.add(((i + 1, j), (i, j + 1)))
        if j > 0: _edges.add(((i, j), (i + 1, j)))
        if i > 0: _edges.add(((i, j), (i, j + 1)))
for e in sorted(_edges):
    _crease(*e)
mirror_all(start_wing)
TAG[0] = "body"

# ---------------- хвіст ----------------
TAIL_BASE = Vector((-0.5, 0, 0.012))
TAIL_ROWS = [(0, 0.5), (0.38, 0.95), (0.76, 1.0), (0.9, 1.0), (0.985, 0.82), (1.0, 0.36)]
TAIL_BONES = []
for k in (3, 2, 1, 0):   # зовнішні знизу, центральне — зверху
    for sgn in ((1, -1) if k else (1,)):
        name = "tC" if k == 0 else ("tL%d" % k if sgn > 0 else "tR%d" % k)
        base = TAIL_BASE + Vector((0.01 * k, sgn * 0.02 * k, -0.014 * k))
        ang = sgn * (1.3 * k)
        fo = frame_open(base, 0, 0.0)
        a = math.radians(ang)
        u = Vector((-math.cos(a), math.sin(a), -0.02)).normalized(); wv = Vector((0, 0, 1)); wv = (wv - u * wv.dot(u)).normalized()
        roll = Matrix.Rotation(sgn * 0.12 * k, 3, u)
        wv = roll @ wv
        fo = (base, u, wv.cross(u), wv)
        L = 0.92 - 0.025 * k
        feather(fo, lambda a_, b_, c_, fo=fo: fo[0] + fo[1] * a_ + fo[2] * b_ + fo[3] * c_, L, 0.185, TAIL_ROWS, 0.06, W(name),
                [C["tail"], C["tail"], C["band"], C["tip"], C["tip"]], [C["tailU"], C["tailU"], C["band"], C["tip"], C["tip"]], thick=0.005)
        TAIL_BONES.append((name, base, base + u * 0.25))
# верхні (сизі) та нижні (кремові) покривні хвоста
for i, (y0, sgn) in enumerate([(0.0, 1), (0.05, 1), (0.05, -1)]):
    b = Vector((-0.42, sgn * y0, 0.05 + 0.008 * (1 - i)))
    fo = frame_open(b, sgn * 6 * (i > 0), 0.0, dz=-0.12)
    feather(fo, lambda a_, b_, c_, fo=fo: fo[0] + fo[1] * a_ + fo[2] * b_ + fo[3] * c_, 0.34, 0.17,
            [(0, 0.6), (0.4, 1.0), (1.0, 0.3)], 0.08, W("tail"), [C["slate"], C["slateL"]], [C["slate"]])
for sgn in (1, -1):
    b = Vector((-0.4, sgn * 0.04, -0.06))
    a = math.radians(sgn * 8)
    u = Vector((-math.cos(a), math.sin(a), 0.2)).normalized(); wv = Vector((0, 0, -1)); wv = (wv - u * wv.dot(u)).normalized()
    fo = (b, u, wv.cross(u), wv)
    feather(fo, lambda a_, b_, c_, fo=fo: fo[0] + fo[1] * a_ + fo[2] * b_ + fo[3] * c_, 0.32, 0.17,
            [(0, 0.6), (0.4, 1.0), (1.0, 0.25)], 0.06, W("tail"), [C["cream"], C["creamS"]], [C["cream"]])

# ---------------- лапки (світ «сидить» -> тіло) ----------------
HIP_B = Vector((-0.06, 0.11, -0.24))
start_leg = len(VP)
hip_w = R_BW @ HIP_B
ank_w = hip_w + Vector((0.03, 0.0, -0.18))
ANKLE = R_WB @ ank_w
FWD_B = R_WB @ Vector((1, 0, 0)); UP_B = R_WB @ Vector((0, 0, 1))
def prism(a, b, ra, rb, col, w, k=6, rot=0.0):
    ax = (b - a).normalized()
    t1 = ax.orthogonal().normalized(); t2 = ax.cross(t1)
    pa = [a + (t1 * math.cos(rot + 2 * math.pi * i / k) + t2 * math.sin(rot + 2 * math.pi * i / k)) * ra for i in range(k)]
    pb = [b + (t1 * math.cos(rot + 2 * math.pi * i / k) + t2 * math.sin(rot + 2 * math.pi * i / k)) * rb for i in range(k)]
    for i in range(k):
        j = (i + 1) % k
        mid = (pa[i] + pb[j]) / 2
        tri(pa[i], pa[j], pb[j], col, w, n=mid - (a + b) / 2)
        tri(pa[i], pb[j], pb[i], col, w, n=mid - (a + b) / 2)
    return pa, pb
# цівка
prism(R_WB @ (hip_w + Vector((0.0, 0, -0.06))), ANKLE, 0.024, 0.02, C["leg"], W("leg.L"), 6)
# «штанці» (оперене стегно)
pa, pb = prism(HIP_B + UP_B * 0.04, R_WB @ (hip_w + Vector((0.012, 0, -0.14))), 0.072, 0.032, C["buff"], W("leg.L"), 7, 0.3)
for i in range(7):
    tri(pb[i], pb[(i + 1) % 7], R_WB @ (hip_w + Vector((0.014, 0, -0.2))), C["buffD"], W("leg.L"), n=-UP_B)
# пальці: три вперед, один назад; кігті темні
toe_dirs = [(-24, 0.13), (0, 0.15), (24, 0.125), (180, 0.085)]
for (ad, L) in toe_dirs:
    a = math.radians(ad)
    dw = Vector((math.cos(a), math.sin(a), 0))
    p0 = ank_w + Vector((0, 0, -0.008))
    p1 = p0 + dw * L * 0.75 + Vector((0, 0, -0.012))
    p2 = p1 + dw * L * 0.32 + Vector((0, 0, -0.03))
    prism(R_WB @ p0, R_WB @ p1, 0.016, 0.012, C["leg"], W("foot.L"), 5)
    prism(R_WB @ p1, R_WB @ p2, 0.011, 0.002, C["talon"], W("foot.L"), 4)
mirror_all(start_leg)
FOOT_PT = R_WB @ (ank_w + Vector((0.03, 0, -0.035)))

print("triangles:", len(VP) // 3)

# ---------------- AO (складене крило, «сидить») -> множник у колір грані ----------------
# Промені з центру кожної грані по півсфері; один множник на грань — пласко, без шуму.
def bake_ao(dist=0.2, rays=40, s_body=0.6, s_feather=0.2):
    from mathutils.bvhtree import BVHTree
    nt_ = len(VF) // 3
    tree = BVHTree.FromPolygons([tuple(p) for p in VF], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(nt_)], epsilon=0.0)
    rr = random.Random(3)
    dirs = []
    for k in range(rays):           # косинусний розподіл, фіксований набір
        u1, u2 = (k + 0.5) / rays, rr.random()
        r_ = math.sqrt(u1); phi = 2 * math.pi * (k * 0.618034 % 1.0)
        dirs.append((r_ * math.cos(phi), r_ * math.sin(phi), math.sqrt(1 - u1)))
    vals = []
    for i in range(nt_):
        a, b, c = VF[3 * i], VF[3 * i + 1], VF[3 * i + 2]
        n = (b - a).cross(c - a)
        if n.length < 1e-12:
            vals.append(1.0); continue
        n.normalize()
        t1 = n.orthogonal().normalized(); t2 = n.cross(t1)
        o = (a + b + c) / 3 + n * 0.003
        hit = 0
        for (x, y, z) in dirs:
            d = t1 * x + t2 * y + n * z
            loc, _, idx, dd = tree.ray_cast(o, d, dist)
            if loc is not None and idx != i:
                hit += 1 - (dd / dist) ** 2 * 0.5
        vals.append(1 - hit / rays)
    for i in range(nt_):
        st = s_feather if VT[3 * i] == "feather" else s_body
        f = 1 - st * (1 - vals[i])
        for k in range(3):
            c = VC[3 * i + k]
            VC[3 * i + k] = (c[0] * f, c[1] * f, c[2] * f)
    print("AO", round(min(vals), 3), round(sum(vals) / len(vals), 3))
if not opt("--no-ao"):
    bake_ao()


# ---------------- Blender: меш, матеріал, арматура ----------------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene

me = bpy.data.meshes.new("kestrel")
nv = len(VP)
me.from_pydata([tuple(p) for p in VP], [], [(i, i + 1, i + 2) for i in range(0, nv, 3)])
me.update()
col_attr = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
for poly in me.polygons:
    poly.use_smooth = False
    for li in poly.loop_indices:
        vi = me.loops[li].vertex_index
        c = VC[vi]
        col_attr.data[li].color = (c[0], c[1], c[2], 1.0)
# UV — планарна проекція кожної грані (для легкої фактури паперу)
uvl = me.uv_layers.new(name="UV")
for poly in me.polygons:
    n = poly.normal
    t1 = n.orthogonal().normalized(); t2 = n.cross(t1)
    for li in poly.loop_indices:
        p = me.vertices[me.loops[li].vertex_index].co
        uvl.data[li].uv = (p.dot(t1) * 1.6, p.dot(t2) * 1.6)
obj = bpy.data.objects.new("kestrel", me)
scene.collection.objects.link(obj)

mat = bpy.data.materials.new("paper")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.82
bsdf.inputs["Metallic"].default_value = 0.0
me.materials.append(mat)

# shape key fold
obj.shape_key_add(name="Basis", from_mix=False)
sk = obj.shape_key_add(name="fold", from_mix=False)
for i, f in enumerate(VF):
    sk.data[i].co = f

arm = bpy.data.armatures.new("rig")
ao = bpy.data.objects.new("rig", arm)
scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.edit_bones
def bone(name, head, tail, parent=None, up=None):
    b = eb.new(name); b.head = head; b.tail = tail
    if up is not None: b.align_roll(up)
    if parent: b.parent = eb[parent]
    b.use_deform = True
    return b
bone("body", Vector((-0.35, 0, 0)), Vector((0.3, 0, 0)), up=Vector((0, 0, 1)))
bone("chest", Vector((0.0, 0, -0.06)), Vector((0.3, 0, -0.14)), "body", up=Vector((0, 0, 1)))
NECK_TOP = HC + RH @ (Vector((-0.1, 0, -0.02)) * HK)
bone("neck", N0 + Vector((0.02, 0, 0)), NECK_TOP, "body", up=Vector((0, 0, 1)))
bone("head", NECK_TOP, HC + RH @ Vector((0.2, 0, 0)), "neck", up=RH @ Vector((0, 0, 1)))
for side, sg in (("L", 1), ("R", -1)):
    m = lambda v: Vector((v.x, v.y * sg, v.z))
    ecs = m(EYE_C); lcs = m(LID_C)
    bone("lid." + side, lcs, lcs + m(en) * 0.04, "head", up=RH @ Vector((0, 0, 1)))
    bone("sh." + side, m(S), m(E), "body", up=Vector((0, 0, 1)))
    bone("fa." + side, m(E), m(WR), "sh." + side, up=Vector((0, 0, 1)))
    bone("hd." + side, m(WR), m(HN), "fa." + side, up=Vector((0, 0, 1)))
    for k in range(7):
        base = lerpv(WR, HN, k / 6); a = math.radians(PRIM_A[k])
        bone("p%d.%s" % (k + 1, side), m(base), m(base + Vector((-math.cos(a), math.sin(a), 0)) * 0.2), "hd." + side, up=Vector((0, 0, 1)))
    hip = m(HIP_B); ank = m(ANKLE)
    bone("leg." + side, hip, ank, "body", up=FWD_B)
    bone("foot." + side, ank, ank + m(FWD_B) * 0.12, "leg." + side, up=UP_B)
bone("tail", Vector((-0.44, 0, 0.012)), Vector((-0.62, 0, 0.0)), "body", up=Vector((0, 0, 1)))
for (name, h, t) in TAIL_BONES:
    bone(name, h, t, "tail", up=Vector((0, 0, 1)))
bpy.ops.object.mode_set(mode="OBJECT")

obj.parent = ao
mod = obj.modifiers.new("rig", "ARMATURE"); mod.object = ao
groups = {}
for i, ws in enumerate(VW):
    for (b, w) in ws:
        if b not in groups:
            groups[b] = obj.vertex_groups.new(name=b)
        groups[b].add([i], w, "ADD")
missing = [b for b in groups if b not in arm.bones]
assert not missing, missing

# точки для коду: кінчик дзьоба, лапки
def empty(name, pos, parent_bone):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    e.parent = ao; e.parent_type = "BONE"; e.parent_bone = parent_bone
    b = arm.bones[parent_bone]
    # parent_type BONE: початок координат — хвіст кістки
    mw = ao.matrix_world @ b.matrix_local @ Matrix.Translation((0, b.length, 0))
    e.matrix_parent_inverse = mw.inverted()
    e.location = pos
    e.empty_display_size = 0.02
    return e
# службові точки для коду (gltf extras на вузлі rig): [кістка, позиція в осях glTF Y-up]
import json
def yup(v):
    return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]
ao["k3dPoints"] = json.dumps({
    "beakTip": ["head", yup(BEAK_TIP)],
    "footL": ["foot.L", yup(FOOT_PT)],
    "footR": ["foot.R", yup(Vector((FOOT_PT.x, -FOOT_PT.y, FOOT_PT.z)))],
})

# ---------------- анімації ----------------
pbs = ao.pose.bones
for pb in pbs:
    pb.rotation_mode = "QUATERNION"
REST_Q = {b.name: b.matrix_local.to_3x3().to_quaternion() for b in arm.bones}
def q_axis(axis, ang):
    return Quaternion(Vector(axis).normalized(), ang)
def set_rot(name, q_arm):
    B = REST_Q[name]
    pbs[name].rotation_quaternion = B.inverted() @ q_arm @ B
def mir(q):
    return Quaternion((q.w, -q.x, q.y, -q.z))
def wing(side, elev=0.0, sweep=0.0, twist=0.0, bone="sh"):
    """elev — кінчик угору, sweep — уперед, twist — передній край униз (для лівого крила)."""
    q = q_axis((1, 0, 0), elev) @ q_axis((0, 0, 1), -sweep) @ q_axis((0, 1, 0), twist)
    return q if side == "L" else mir(q)

def reset_pose():
    for pb in pbs:
        pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)

def key(names, f):
    for n in names:
        pbs[n].keyframe_insert("rotation_quaternion", frame=f, group=n)
        if n in ("chest",) or n.startswith("lid"):
            pbs[n].keyframe_insert("scale", frame=f, group=n)

WING_BONES = [f"{b}.{s}" for s in "LR" for b in ["sh", "fa", "hd"] + ["p%d" % (k + 1) for k in range(7)]]
TAIL_ALL = ["tail"] + [n for (n, _, _) in TAIL_BONES]
HEAD_BONES = ["chest", "neck", "head", "lid.L", "lid.R"]
tail_sign = {n: (1 if n.startswith("tL") else -1 if n.startswith("tR") else 0) for n in TAIL_ALL}
tail_k = {n: (int(n[2]) if n[:2] in ("tL", "tR") else 0) for n in TAIL_ALL}

def tail_pose(fan=0.0, pitch=0.0):
    set_rot("tail", q_axis((0, 1, 0), -pitch))
    for n in TAIL_ALL[1:]:
        set_rot(n, q_axis((0, 0, 1), tail_sign[n] * tail_k[n] * fan))

def wings_pose(fn):
    for side in "LR":
        d = fn(side)
        for b in ("sh", "fa", "hd"):
            e, sw, tw = d.get(b, (0, 0, 0))
            set_rot(f"{b}.{side}", wing(side, e, sw, tw))
        for k in range(7):
            e, sw, tw = d.get("p%d" % (k + 1), (0, 0, 0))
            set_rot(f"p{k + 1}.{side}", wing(side, e, sw, tw))

def glide_d(t):
    s = math.sin(2 * math.pi * t)
    d = {"sh": (0.13 + 0.03 * s, -0.05, 0.03), "fa": (0.02, 0.0, 0.0), "hd": (0.05 + 0.02 * s, -0.16, -0.02)}
    for k in range(7):
        d["p%d" % (k + 1)] = (0.025 * k / 6 + 0.012 * math.sin(2 * math.pi * 3 * t + k), (k - 3) * 0.012, 0.0)
    return d

def flap_d(ph):
    up = max(0.0, -math.sin(ph))
    d = {
        "sh": (0.16 + 0.86 * math.cos(ph), 0.1 * math.sin(ph) - 0.14 * up, 0.24 * math.sin(ph) - 0.12 * up),
        "fa": (0.22 * math.cos(ph - 0.6) - 0.06, 0.4 * up, 0.05 * math.sin(ph - 0.4)),
        "hd": (0.34 * math.cos(ph - 1.1) - 0.04, -0.12 - 0.95 * up, 0.22 * math.sin(ph - 0.7)),
    }
    for k in range(7):
        lag = 0.16 * (k / 6) * math.cos(ph - 1.5)
        d["p%d" % (k + 1)] = (lag, (k - 3) * (0.018 + 0.03 * up), 0.05 * (k / 6) * math.sin(ph - 1.2))
    return d

def flare_d(ph):
    b = math.cos(ph)
    d = {
        "sh": (0.5 + 0.32 * b, 0.48 + 0.08 * b, -0.55 - 0.12 * math.sin(ph)),
        "fa": (0.05 + 0.1 * math.cos(ph - 0.6), -0.05, -0.1),
        "hd": (0.14 + 0.18 * math.cos(ph - 1.0), 0.12, -0.12),
    }
    for k in range(7):
        d["p%d" % (k + 1)] = (0.1 * k / 6 + 0.06 * math.cos(ph - 1.4) * k / 6, (k - 3) * 0.075, -0.05)
    return d

def fold_mid():
    return {"sh": (0.55, -0.55, 0.15), "fa": (0.0, 0.5, 0.0), "hd": (0.1, -0.9, 0.0)}

def blend_d(a, b, t):
    out = {}
    for k in set(a) | set(b):
        x = a.get(k, (0, 0, 0)); y = b.get(k, (0, 0, 0))
        out[k] = tuple(x[i] + (y[i] - x[i]) * t for i in range(3))
    return out

ACTIONS = []
def make_action(name, frames, fn, bones):
    act = bpy.data.actions.new(name)
    ao.animation_data_create()
    ao.animation_data.action = act
    for f in range(frames + 1):
        reset_pose()
        fn(f / frames)
        key(bones, f)
    for fc in act.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
    tr = ao.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 0, act); st.mute = True
    ao.animation_data.action = None
    ACTIONS.append(name)

FPS = 24
scene.render.fps = FPS
smooth = lambda x: x * x * (3 - 2 * x)

def f_flap(t):
    ph = 2 * math.pi * t
    wings_pose(lambda s: flap_d(ph))
    tail_pose(0.04 + 0.02 * math.sin(ph), 0.05 * math.sin(ph + 1.0))
make_action("flap", 24, f_flap, WING_BONES + TAIL_ALL)

def f_glide(t):
    wings_pose(lambda s: glide_d(t))
    tail_pose(0.07 + 0.015 * math.sin(2 * math.pi * t), 0.03 * math.sin(2 * math.pi * t))
make_action("glide", 48, f_glide, WING_BONES + TAIL_ALL)

def f_flare(t):
    ph = 2 * math.pi * 2 * t
    wings_pose(lambda s: flare_d(ph))
    tail_pose(0.2, 0.42 + 0.04 * math.sin(ph))
make_action("flare", 24, f_flare, WING_BONES + TAIL_ALL)

def f_fold(t):
    if t < 0.4:
        d = blend_d(glide_d(0), fold_mid(), smooth(t / 0.4))
    else:
        d = blend_d(fold_mid(), {}, smooth((t - 0.4) / 0.6))
    wings_pose(lambda s: d)
    tail_pose(0.07 * (1 - smooth(t)), 0.0)
make_action("fold", 24, f_fold, WING_BONES + TAIL_ALL)

HEAD_FWD = RH @ Vector((1, 0, 0)); HEAD_UP = RH @ Vector((0, 0, 1))
def lid_scale(v):
    s = 1 + (1 / LID_S - 1) * v
    for n in ("lid.L", "lid.R"):
        pbs[n].scale = (s, s, s)
def blink(t, at, dur=0.05):
    x = (t - at) / dur
    return max(0.0, 1 - abs(x)) if abs(x) < 1 else 0.0
def f_idle(t):
    ph = 2 * math.pi * t
    br = 1 + 0.022 * (0.5 - 0.5 * math.cos(2 * ph))
    pbs["chest"].scale = (br, br, br)
    set_rot("neck", q_axis(HEAD_UP, 0.06 * math.sin(ph)))
    set_rot("head", q_axis(HEAD_FWD, 0.1 * math.sin(ph + 0.6)) @ q_axis(HEAD_UP, 0.12 * math.sin(ph * 2 + 0.3)) @ q_axis((0, 1, 0), 0.04 * math.sin(ph * 3)))
    lid_scale(max(blink(t, 0.3), blink(t, 0.78), blink(t, 0.86)))
make_action("idle", 96, f_idle, HEAD_BONES)

def f_peck(t):
    k = math.sin(math.pi * t) ** 2
    set_rot("neck", q_axis((0, 1, 0), 0.42 * k))
    set_rot("head", q_axis((0, 1, 0), 0.5 * k))
    lid_scale(0.6 * k)
    pbs["chest"].scale = (1, 1, 1)
make_action("peck", 24, f_peck, HEAD_BONES)

reset_pose()
scene.frame_set(0)

glb = opt("--glb")
if glb:
    os.makedirs(os.path.dirname(os.path.abspath(glb)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(
        filepath=glb, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS",
        export_force_sampling=True, export_frame_step=1, export_morph=True, export_morph_normal=False,
        export_morph_animation=False, export_skins=True, export_def_bones=True, export_normals=False,
        export_texcoords=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False,
        export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False,
        export_anim_slide_to_zero=True, export_reset_pose_bones=True, export_yup=True,
        export_apply=False, export_materials="EXPORT", export_extras=True, use_active_scene=True)
    print("exported", glb, os.path.getsize(glb))

# ---------------- рендер (close-up / постер) ----------------
render = opt("--render")
if render:
    view = opt("--view", "perch")
    sk.value = 1.0 if view in ("perch", "poster", "back") else 0.0
    reset_pose()
    if view == "flight":
        for pb in pbs: pb.rotation_quaternion = (1, 0, 0, 0)
        wings_pose(lambda s: glide_d(0.0)); tail_pose(0.3, 0.0)
        set_rot("neck", q_axis((0, 1, 0), -0.55 * PB)); set_rot("head", q_axis((0, 1, 0), -0.45 * PB))
        ao.rotation_euler = (0.25, -0.12, 0.0)
    elif view == "flare":
        wings_pose(lambda s: flare_d(0.0)); tail_pose(0.2, 0.42); sk.value = 0.0
        ao.rotation_euler = (0, -0.75, 0)
    else:
        ao.rotation_euler = (0, -PB, 0)   # тіло нахилене — птах сидить
    bpy.context.view_layer.update()
    sc = scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(opt("--samples", 48))
    sc.cycles.use_denoising = True
    sc.render.resolution_x = int(opt("--w", 1000)); sc.render.resolution_y = int(opt("--h", 1250))
    sc.render.film_transparent = view == "poster"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "Medium High Contrast" if "Medium High Contrast" in [i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items] else "None"
    world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*lin("#f3c9a8"), 1); bg.inputs[1].default_value = 0.5
    def light(name, typ, loc, rot, energy, size=1.0, color=(1, 0.95, 0.88)):
        ld = bpy.data.lights.new(name, typ); ld.energy = energy; ld.color = color
        if typ == "AREA": ld.size = size
        lo = bpy.data.objects.new(name, ld); lo.location = loc; lo.rotation_euler = rot
        sc.collection.objects.link(lo)
    def sun(name, frm, energy, color=(1, 0.95, 0.88)):
        ld = bpy.data.lights.new(name, "SUN"); ld.energy = energy; ld.color = color; ld.angle = math.radians(3)
        lo = bpy.data.objects.new(name, ld)
        lo.rotation_euler = Vector(frm).normalized().to_track_quat("Z", "Y").to_euler()
        sc.collection.objects.link(lo)
    sun("key", (2.0, 6.0, 6.5), 3.6)
    sun("fill", (-5.0, 3.0, -1.0), 0.7, (1, 0.82, 0.7))
    sun("rim", (-2.0, -5.0, 3.0), 2.4, (1, 0.96, 0.9))
    cam = bpy.data.cameras.new("cam"); cam.lens = float(opt('--lens', 100))
    co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co); sc.camera = co
    tgt = Vector((0.05, 0, 0.05)) if view != "flight" else Vector((0, 0, 0.1))
    if view == "poster":
        tgt = Vector((-0.12, 0, -0.32))
    if opt("--tgt"):
        tgt = Vector(tuple(float(v) for v in opt("--tgt").split(",")))
    if view == "flight":
        co.location = (0.6, -9.0, 4.0)
    elif view == "back":
        co.location = (-3.0, 7.5, 1.6)
    else:
        co.location = tuple(float(v) for v in opt("--cam", "1.6,7.8,0.7").split(","))
    d = (tgt - co.location); co.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    if view in ("perch", "poster", "back"):
        # паперовий постамент (як на референсі)
        if opt("--block"):
            fw = Matrix.Rotation(-PB, 3, "Y") @ FOOT_PT
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.3, depth=0.42, location=(fw.x, 0, fw.z - 0.02 - 0.21), rotation=(0, 0, 0.3))
            blk = bpy.context.active_object
            bm = bpy.data.materials.new("blk"); bm.use_nodes = True
            bm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin("#a88a74"), 1)
            bm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
            for poly in blk.data.polygons:
                poly.use_smooth = False
            blk.data.materials.append(bm)
    sc.render.filepath = os.path.abspath(render)
    bpy.ops.render.render(write_still=True)
    print("rendered", render)
