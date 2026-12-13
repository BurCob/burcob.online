# Риг і анімації для AI-моделі боривітра (TRELLIS, з референсу Антона).
# Вхід: assets-src/kestrel-ai.glb (птах "kestrel" + постамент "perch", сидить; X — дзьоб, Z — вгору, висота 1).
# Вихід: GLB зі скіном, кліпами flap/glide/flare/fold/idle/peck, окремим постаментом і точками для коду.
#   blender -b --factory-startup -P rig_ai_kestrel.py -- --in assets-src/kestrel-ai.glb --glb out/kestrel-raw.glb [--tex 1024]
# Геометрію й текстуру не змінюємо. Крила: копія граней складеного крила (трохи над оригіналом),
# яка розкривається кістками sh/fa/hd; під нею лишається оригінальна поверхня тіла.
import bpy, bmesh, sys, math, json, os
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def opt(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

SRC = opt("--in", "assets-src/kestrel-ai.glb")
OUT = opt("--glb", "out/kestrel-raw.glb")
TEX = int(opt("--tex", "1024"))
TEXQ = int(opt("--texq", "86"))
WN = float(opt("--wn", "0.1"))       # мінімальна «назовнішність» нормалі грані крила
WELD = float(opt("--weld", "0.006"))       # зварювання копії крила
WCLEAN = opt("--wclean", "1") == "1"       # v11: чистка рваних країв копії крила
_LP = int(opt("--lowpoly", "1300")) > 0   # v13: на великих гранях агресивна чистка країв з'їла б крило
# v18: «clean» — замість копії складеного крила з AI-меша (рвані острівці, асиметрія 70/37 вершин -> шипи при змаху)
# будуємо чисті симетричні low-poly крила-аркуші (орігамі), жорстко прив'язані до кісток sh/fa/hd. «copy» — стара поведінка.
CLEAN = opt("--wings", "clean") == "clean"
WTHIN = float(opt("--wthin", "0.12")); WPASS = int(opt("--wpass", "5")); WISL = float(opt("--wisl", "0.08")); WOPEN = int(opt("--wopen", "2"))
PB = 0.72            # нахил тіла, коли сидить (== PB у kestrel.js і PERCH_PITCH у hero3d.js)
LENGTH = 2.7         # довжина птаха (дзьоб—хвіст) у bind-позі, одиниці сцени

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
scene = bpy.context.scene
bird = bpy.data.objects["kestrel"]
perch = bpy.data.objects["perch"]
for o in (bird, perch):
    o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)

# ---------------- крила: вибір граней (у «сидячих» координатах, висота 1) ----------------
P = [(0.13, 0.80), (0.14, 0.62), (0.10, 0.50), (0.02, 0.42), (-0.15, 0.39), (-0.32, 0.34), (-0.48, 0.27),
     (-0.62, 0.20), (-0.65, 0.32), (-0.45, 0.48), (-0.30, 0.62), (-0.17, 0.75), (-0.06, 0.82), (0.06, 0.83)]
def inside(x, z):
    c = False; n = len(P)
    for i in range(n):
        x1, z1 = P[i]; x2, z2 = P[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c

me = bird.data
bm = bmesh.new(); bm.from_mesh(me)
bm.faces.ensure_lookup_table()
uvl = bm.loops.layers.uv.active
TAG = bm.verts.layers.int.new("side")      # 0 — тіло, 1 — ліве крило (+Y), -1 — праве
for v in bm.verts: v[TAG] = 0
wing_faces = {1: [], -1: []}
for f in bm.faces:
    c = f.calc_center_median(); n = f.normal
    for s in (1, -1):
        # v13.1: без шиї (x > 0.04 і z > 0.62) — інакше шматок «крила» лишався збоку шиї, коли голова поверталась
        if c.y * s > 0.03 and n.y * s > WN and inside(c.x, c.z) and not (c.x > 0.04 and c.z > 0.62) and c.z < 0.72:
            wing_faces[s].append(f)
for s in (() if CLEAN else (1, -1)):
    res = bmesh.ops.duplicate(bm, geom=wing_faces[s])
    nv = [g for g in res["geom"] if isinstance(g, bmesh.types.BMVert)]
    nf = [g for g in res["geom"] if isinstance(g, bmesh.types.BMFace)]
    # v10: зварюємо копію (окремі «острівці» генерованого меша), щоб при розкритті не з'являлись щілини
    if WELD > 0:
        bmesh.ops.remove_doubles(bm, verts=nv, dist=WELD)
        nv = [v for v in nv if v.is_valid]; nf = [f for f in nf if f.is_valid]
    # v11: чистимо рвані краї копії: дрібні острівці, тонкі «шипи» й завернуті грані на межі, потім згладжуємо контур
    if WCLEAN:
        fs = set(nf); seen = set(); small = []; isls = []
        for f0 in nf:
            if f0 in seen: continue
            isl = []; stack = [f0]; seen.add(f0)
            while stack:
                f = stack.pop(); isl.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g in fs and g not in seen: seen.add(g); stack.append(g)
            isls.append(isl)
        # v12: окрім дрібних — і вузькі довгі «смужки»-острівці (видно ззаду на напіврозкритому крилі):
        # лишаємо тільки острівці з площею >= WISL від найбільшого
        areas = [sum(f.calc_area() for f in isl) for isl in isls]
        amax = max(areas) if areas else 0
        for isl, ar in zip(isls, areas):
            if len(isl) < 12 or ar < WISL * amax: small += isl
        def bnd(f): return any(sum(1 for g in e.link_faces if g in fs) == 1 for e in f.edges)
        def thin(f):
            m = max(e.calc_length() for e in f.edges)
            return m > 0 and f.calc_area() / (m * m) < WTHIN
        bad = set(small)
        for it in range(WPASS):
            cand = [f for f in fs if f not in bad and bnd(f) and (thin(f) or f.normal.y * s < 0.22)]
            if not cand: break
            bad.update(cand); fs.difference_update(cand)
        fs.difference_update(bad)
        # v12: морфологічне «відкриття» по сусідству граней: k разів зрізаємо край, потім k разів нарощуємо назад;
        # що не повернулось — вузькі смужки-пір'їни, які ззаду виглядають темними нитками
        if WOPEN > 0:
            def nbrs(f):
                return {g for e in f.edges for g in e.link_faces if g is not f}
            core = set(fs)
            for it in range(WOPEN):
                edge = {f for f in core if any(g not in core for g in nbrs(f)) or any(len(e.link_faces) == 1 for e in f.edges)}
                core -= edge
            grown = set(core)
            for it in range(WOPEN + 1):
                grown |= {g for f in grown for g in nbrs(f) if g in fs}
            thin_strips = fs - grown
            bad.update(thin_strips); fs -= thin_strips
            print("wing open", s, "strip faces", len(thin_strips))
        bmesh.ops.delete(bm, geom=list(bad), context="FACES")
        nf = [f for f in nf if f.is_valid]; nv = [v for v in nv if v.is_valid]
        fs = set(nf)
        for it in range(3):
            moved = {}
            for v in nv:
                be = [e for e in v.link_edges if sum(1 for g in e.link_faces if g in fs) == 1]
                if len(be) == 2:
                    a, b = be[0].other_vert(v).co, be[1].other_vert(v).co
                    moved[v] = v.co * 0.5 + (a + b) * 0.25
            for v, c in moved.items(): v.co = c
        print("wing clean", s, "removed", len(bad), "islands", len(isls), "areas", sorted((round(a / amax, 3) for a in areas), reverse=True)[:8])
    # трохи назовні, щоб у спокої копія лежала поверх оригіналу без z-fighting
    for v in nv:
        nn = Vector()
        for f in v.link_faces:
            if f in nf: nn += f.normal
        if nn.length > 0: v.co += nn.normalized() * 0.004
        v.co.y += 0.0015 * s
        v[TAG] = s
    print("wing", s, "faces", len(nf))

# v13: low-poly «орігамі» (великі плоскі аркуші, однотонні грані, різкі плями й око) — див. lowpoly.py.
# Робимо ПІСЛЯ копіювання крил: копія — окремий острів, спрощується разом з усім і лишається цілим аркушем.
LOWPOLY = int(opt("--lowpoly", "1300"))
if LOWPOLY > 0:
    bm.to_mesh(me); bm.free(); me.update()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import lowpoly as LP
    LP.lowpoly(bird, target=LOWPOLY, planar_deg=float(opt("--lp-planar", "3")), palette_k=int(opt("--lp-k", "12")), pal_mix=float(opt("--lp-mix", "0.8")), S=int(opt("--lp-tex", "1024")))
    me = bird.data
    bm = bmesh.new(); bm.from_mesh(me)
    TAG = bm.verts.layers.int.get("side")
    # дрібні відірвані шматочки копії крила (видно ззаду як «плямки» поруч із розкритим крилом) — геть
    bm.faces.ensure_lookup_table()
    for sd in (1, -1):
        fs = {f for f in bm.faces if all(v[TAG] == sd for v in f.verts)}
        seen = set(); isls = []
        for f0 in fs:
            if f0 in seen: continue
            isl = []; st = [f0]; seen.add(f0)
            while st:
                f = st.pop(); isl.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g in fs and g not in seen: seen.add(g); st.append(g)
            isls.append(isl)
        if not isls: continue
        ar = [sum(f.calc_area() for f in i) for i in isls]
        drop = [f for i, a in zip(isls, ar) if a < 0.2 * max(ar) for f in i]
        dv = {v for f in drop for v in f.verts}
        bmesh.ops.delete(bm, geom=drop, context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in dv if v.is_valid and not v.link_faces], context="VERTS")
        print("lowpoly wing islands", sd, len(isls), "dropped", len(drop), "areas", sorted((round(a / max(ar), 3) for a in ar), reverse=True))
    print("lowpoly side counts", {k: sum(1 for v in bm.verts if v[TAG] == k) for k in (-1, 0, 1)}, "other", sum(1 for v in bm.verts if v[TAG] not in (-1, 0, 1)))

# ---------------- v18: чисті крила-аркуші (сидячі координати, висота птаха 1) ----------------
# Складене крило лежить уздовж боку: плече (спереду, вгорі) -> кінчик першорядних (позаду, внизу).
# Ряди поперек крила; кожен ряд жорстко належить одній кістці (wseg 1=sh, 2=fa, 3=hd), тож при змаху
# аркуш згинається лише по «складках» між сегментами, як папір, — без розтягнутих граней і шипів.
WPTS = {}
if CLEAN:
    from mathutils.bvhtree import BVHTree
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.faces.ensure_lookup_table()
    uvl = bm.loops.layers.uv.active
    body_f = [f for f in bm.faces if all(v[TAG] == 0 for v in f.verts)]
    bvh = BVHTree.FromPolygons([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in body_f])
    WSEG = bm.verts.layers.int.new("wseg")
    SH2 = Vector((float(opt("--wsh-x", "0.10")), float(opt("--wsh-z", "0.655"))))
    TP2 = Vector((float(opt("--wtip-x", "-0.66")), float(opt("--wtip-z", "0.25"))))
    ax2 = TP2 - SH2; L2 = ax2.length; ax2.normalize(); nrm2 = Vector((-ax2.y, ax2.x))   # nrm2 — до верхнього (переднього) краю
    if nrm2.y < 0: nrm2 = -nrm2
    # (u уздовж, верхня півширина, нижня півширина, сегмент) — силует крила боривітра: широке біля плеча, гострий кінчик
    WW = float(opt("--wwidth", "1.45"))
    ROWS = [(u, a * WW, b * WW, g) for u, a, b, g in
            [(0.00, 0.050, 0.080, 1), (0.18, 0.062, 0.100, 1), (0.36, 0.058, 0.100, 2), (0.52, 0.048, 0.088, 2),
             (0.66, 0.036, 0.070, 3), (0.80, 0.022, 0.046, 3), (0.92, 0.010, 0.020, 3), (1.00, 0.0, 0.0, 3)]]
    # палітра крила з текстури тіла: верх/внутрішня частина — руда спина, кінчик і задній край — темні першорядні
    _img = [n.image for n in bird.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE"][0]
    _W, _H = _img.size; _px = _img.pixels[:]
    def _col(uv):
        i = (int(min(max(uv.y, 0), 1) * (_H - 1)) * _W + int(min(max(uv.x, 0), 1) * (_W - 1))) * 4
        return Vector(_px[i:i + 3])
    _cand = []
    for f in body_f:
        uvc = sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
        _cand.append((uvc, _col(uvc), f.calc_area()))
    def pick(target, rank=0):
        t = Vector(target)
        best = sorted((c for c in _cand if c[2] > 1e-4), key=lambda c: (c[1] - t).length)
        return best[min(rank, len(best) - 1)][0]
    PAL = {"rufous": pick((0.62, 0.30, 0.13)), "rufous2": pick((0.52, 0.24, 0.10)), "dark": pick((0.16, 0.14, 0.14)), "dark2": pick((0.26, 0.24, 0.24))}
    print("wing palette", {k: tuple(round(x, 2) for x in _col(v)) for k, v in PAL.items()})
    OFF = float(opt("--woff", "0.016")); RIDGE = float(opt("--wridge", "0.012"))
    def surf_y(x, z, s):
        hit = bvh.ray_cast(Vector((x, s * 1.0, z)), Vector((0, -s, 0)))
        if hit[0] is not None: return hit[0].y
        near = bvh.find_nearest(Vector((x, 0.0, z)))
        return near[0].y if near[0] is not None and near[0].y * s > 0 else s * 0.04
    def body_uv(p):
        loc, _n, fi, _d = bvh.find_nearest(p)
        f = body_f[fi]
        return sum((l[uvl].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
    for s, side in ((1, "L"), (-1, "R")):
        rows = []
        for u, a, b, seg in ROWS:
            c = SH2 + ax2 * (u * L2)
            pts = [c + nrm2 * a, c, c - nrm2 * b] if a > 0 or b > 0 else [c]
            vs = []
            for k, q in enumerate(pts):
                y = surf_y(q.x, q.y, s)
                # складка-гребінь уздовж осі (середній ряд трохи назовні) — «паперовий» злам
                y += s * (OFF + (RIDGE if (len(pts) == 3 and k == 1) else 0.0) * (1 - u))
                v = bm.verts.new((q.x, y, q.y)); v[TAG] = s; v[WSEG] = seg
                vs.append(v)
            rows.append(vs)
        sh3 = Vector((SH2.x, surf_y(SH2.x, SH2.y, s) + s * OFF, SH2.y))
        def at(u):
            c = SH2 + ax2 * (u * L2); return Vector((c.x, surf_y(c.x, c.y, s) + s * OFF, c.y))
        WPTS[s] = (sh3, at(0.36), at(0.66), at(1.0))
        nf = []
        for r0, r1 in zip(rows, rows[1:]):
            if len(r1) == 3:
                quads = [(r0[0], r0[1], r1[1], r1[0]), (r0[1], r0[2], r1[2], r1[1])]
                for q in quads:
                    nf.append(bm.faces.new((q[0], q[1], q[2]))); nf.append(bm.faces.new((q[0], q[2], q[3])))
            else:
                nf.append(bm.faces.new((r0[0], r0[1], r1[0]))); nf.append(bm.faces.new((r0[1], r0[2], r1[0])))
        bm.normal_update()
        for f in nf:
            if f.normal.y * s < 0: f.normal_flip()
            # однотонна грань кольору тіла під нею (орігамі): усі кути -> UV центру найближчої грані тіла
            c = f.calc_center_median()
            cu = ((Vector((c.x, c.z)) - SH2).dot(ax2)) / L2; cv = (Vector((c.x, c.z)) - SH2).dot(nrm2)
            if cu > 0.62 or (cu > 0.4 and cv < -0.03 * WW): key = "dark" if (len(nf) + nf.index(f)) % 2 else "dark2"
            else: key = "rufous" if cv > -0.02 or nf.index(f) % 2 else "rufous2"
            uv0 = PAL[key]
            for l in f.loops: l[uvl].uv = uv0
            f.smooth = False
        print("clean wing", side, "verts", sum(len(r) for r in rows), "faces", len(nf))
    bm.to_mesh(me); me.update()
    bm.free(); bm = bmesh.new(); bm.from_mesh(me); TAG = bm.verts.layers.int.get("side")

# ---------------- службові точки (у сидячих координатах) ----------------
body_verts = [v for v in bm.verts if v[TAG] == 0]
beak = max(body_verts, key=lambda v: v.co.x + 0.3 * v.co.z).co.copy()
def feet_centroid(s):
    pts = [v.co for v in body_verts if v.co.z < 0.245 and v.co.y * s > 0.0 and -0.2 < v.co.x < 0.15]
    return sum(pts, Vector()) / len(pts)
FOOT = {1: feet_centroid(1), -1: feet_centroid(-1)}
if LOWPOLY > 0 and LP.FEET_INFO:
    # v13.1: точка лапки = центр підошви на рівні FZ -> на сайті підошва стоїть рівно на верхньому краї «b»
    FOOT = {s_: LP.FEET_INFO[s_].copy() for s_ in (1, -1)}
FOOT_C = (FOOT[1] + FOOT[-1]) / 2
print("beak", beak, "feet", FOOT[1], FOOT[-1])

# ---------------- перетворення: тіло горизонтально (нахил -PB), початок — між лапками, масштаб ----------------
R = Matrix.Rotation(PB, 4, "Y")          # +PB навколо Y опускає дзьоб
T0 = Matrix.Translation(-FOOT_C)
tmp = [R @ (T0 @ v.co) for v in bm.verts if v[TAG] == 0]
ext = max(p.x for p in tmp) - min(p.x for p in tmp)
S = LENGTH / ext
XF = Matrix.Scale(S, 4) @ R @ T0
def xf(p): return XF @ Vector(p)
bm.transform(XF)
bm.normal_update()
bm.to_mesh(me); bm.free()
me.update()
print("scale", S)

# постамент: прибираємо кінчики пальців, що лишилися на верхній грані після розрізу (жовті/темні острівці)
def clean_perch():
    pm = perch.data
    img = [n.image for n in pm.materials[0].node_tree.nodes if n.type == "TEX_IMAGE"][0]
    Wd, Hd = img.size; px = img.pixels[:]
    bmp = bmesh.new(); bmp.from_mesh(pm)
    uv = bmp.loops.layers.uv.active
    ztop = max(v.co.z for v in bmp.verts)
    def col(f):
        u = sum(l[uv].uv.x for l in f.loops) / len(f.loops); v = sum(l[uv].uv.y for l in f.loops) / len(f.loops)
        i = (int(v * (Hd - 1)) * Wd + int(u * (Wd - 1))) * 4
        return px[i], px[i + 1], px[i + 2]
    # контур верхньої грані: максимальний радіус по секторах (вершини трохи нижче верху)
    cx = sum(v.co.x for v in bmp.verts) / len(bmp.verts); cy = sum(v.co.y for v in bmp.verts) / len(bmp.verts)
    NB = 36; rmax = [0.0] * NB
    for v in bmp.verts:
        if v.co.z > ztop - 0.04:
            a_ = math.atan2(v.co.y - cy, v.co.x - cx); k = int((a_ + math.pi) / (2 * math.pi) * NB) % NB
            rmax[k] = max(rmax[k], math.hypot(v.co.x - cx, v.co.y - cy))
    def inner(c):
        a_ = math.atan2(c.y - cy, c.x - cx); k = int((a_ + math.pi) / (2 * math.pi) * NB) % NB
        rr = min(rmax[k], rmax[(k + 1) % NB], rmax[k - 1])
        return math.hypot(c.x - cx, c.y - cy) < rr - 0.035
    bad = []
    for f in bmp.faces:
        c = f.calc_center_median()
        if c.z < ztop - 0.09: continue
        r, g, b_ = col(f)
        yellow = (r > 0.5 and g > 0.4 and b_ < 0.5 * g and (r - b_) > 0.3) or (g > 0.68 * r and b_ < 0.45 * g and abs(f.normal.z) < 0.6)
        dark = max(r, g, b_) < 0.25 or (max(r, g, b_) - min(r, g, b_) < 0.08 and max(r, g, b_) < 0.36 and c.z > ztop - 0.03)
        toe_zone = c.z > ztop - 0.06 and f.normal.z < 0.85 and inner(c)
        if yellow or dark or toe_zone or (f.normal.z < -0.2 and c.z > ztop - 0.03): bad.append(f)
    # жовті пальці: будь-який кут грані жовтий -> насіння, далі 2 кільця сусідів у верхній смузі
    def yel_any(f):
        for l in f.loops:
            u, v = l[uv].uv
            i = (int(v * (Hd - 1)) * Wd + int(u * (Wd - 1))) * 4
            r, g, b_ = px[i:i + 3]
            if r > 0.45 and g > 0.35 and b_ < 0.6 * g: return True
        return False
    band = lambda f: f.calc_center_median().z > ztop - 0.05
    seeds = {f for f in bmp.faces if band(f) and yel_any(f)}
    for _ in range(2):
        grow = set()
        for f in seeds:
            for v in f.verts:
                for g2 in v.link_faces:
                    if band(g2) and g2.normal.z < 0.85: grow.add(g2)
        seeds |= grow
    for f in seeds:
        if f not in bad: bad.append(f)
    # разом із сусідами-«стовпчиками» пальців (вертикальні грані над верхом)
    for f in bmp.faces:
        c = f.calc_center_median()
        if c.z > ztop - 0.012 and abs(f.normal.z) < 0.5 and f not in bad: bad.append(f)
    bmesh.ops.delete(bmp, geom=bad, context="FACES")
    res = bmesh.ops.holes_fill(bmp, edges=bmp.edges, sides=0)
    # нові грані беруть UV найближчої «чистої» грані верху
    def brown(f):
        r, g, b_ = col(f)
        return r > g > b_ and r - b_ > 0.1 and r > 0.3 and not yel_any(f)
    good = [f for f in bmp.faces if f not in res["faces"] and f.calc_center_median().z > ztop - 0.02 and f.normal.z > 0.9 and brown(f)]
    for f in res["faces"]:
        c = f.calc_center_median()
        g = min(good, key=lambda q: (q.calc_center_median() - c).length)
        guv = sum((l[uv].uv for l in g.loops), Vector((0, 0))) / len(g.loops)
        for l in f.loops: l[uv].uv = guv
    # залишки пальців — шпички над верхньою гранню: притискаємо до площини верху й перефарбовуємо UV
    zs = sorted(v.co.z for v in bmp.verts if v.co.z > ztop - 0.03)
    zplane = zs[int(len(zs) * 0.6)]
    hit = set()
    for v in bmp.verts:
        if v.co.z > zplane + 0.001:
            v.co.z = zplane; hit.update(v.link_faces)
    bmp.normal_update()
    good2 = [f for f in bmp.faces if f not in hit and f.calc_center_median().z > zplane - 0.01 and f.normal.z > 0.9 and brown(f)]
    for f in hit:
        c = f.calc_center_median()
        g = min(good2, key=lambda q: (q.calc_center_median() - c).length)
        guv = sum((l[uv].uv for l in g.loops), Vector((0, 0))) / len(g.loops)
        for l in f.loops: l[uv].uv = guv
    # v10: темні плями/залишки пальців на верхній грані — теж на UV найближчої чистої грані
    def darkish(f):
        r, g, b_ = col(f)
        return max(r, g, b_) < 0.3 or yel_any(f)
    good3 = [f for f in bmp.faces if f.calc_center_median().z > zplane - 0.015 and f.normal.z > 0.85 and brown(f) and not darkish(f)]
    nre = 0
    for f in bmp.faces:
        c = f.calc_center_median()
        if c.z > zplane - 0.015 and f.normal.z > 0.6 and darkish(f) and good3:
            g = min(good3, key=lambda q: (q.calc_center_median() - c).length)
            guv = sum((l[uv].uv for l in g.loops), Vector((0, 0))) / len(g.loops)
            for l in f.loops: l[uv].uv = guv
            nre += 1
    print("perch top recoloured", nre)
    bmp.to_mesh(pm); bmp.free()
    print("perch spikes flattened", len(hit), "plane", round(zplane, 4))
    print("perch cleaned", len(bad), "filled", len(res["faces"]))
    return zplane
PERCH_TOP = clean_perch()
# постамент: без нахилу, низ — у z=0, центр — під лапками; ті самі одиниці
pz = min(v.co.z for v in perch.data.vertices)
perch.data.transform(Matrix.Scale(S, 4) @ Matrix.Translation((-FOOT_C.x, -FOOT_C.y, -pz)))
pv = perch.data.vertices
PERCH_DIM = [max(v.co[i] for v in pv) - min(v.co[i] for v in pv) for i in range(3)]
print("perch dims", PERCH_DIM)

# ---------------- кістки (сидячі координати -> bind) ----------------
SIT = {
    "body": ((-0.30, 0, 0.48), (0.06, 0, 0.70)),
    "chest": ((0.02, 0, 0.52), (0.13, 0, 0.62)),
    # v11: шия з двох кісток — поворот голови розподіляється по всій шиї, без складок біля грудей
    "neck": ((0.05, 0, 0.655), (0.08, 0, 0.735)),
    "neck2": ((0.08, 0, 0.735), (0.10, 0, 0.79)),
    "head": ((0.10, 0, 0.79), (0.28, 0, 0.84)),
    "tail": ((-0.36, 0, 0.42), (-0.70, 0, 0.12)),
}
# крило: вісь від плеча до кінчика за вершинами копії
mv = me.vertices
side_attr = me.attributes["side"].data
def wing_pts(s):
    if CLEAN:
        sh, el, wr, tip = (xf(p) for p in WPTS[s])
        return sh, el, wr, tip, None
    vs = [mv[i].co for i in range(len(mv)) if side_attr[i].value == s]
    xs = sorted(vs, key=lambda c: c.x)
    k = max(8, len(xs) // 25)
    tip = sum(xs[:k], Vector()) / k
    front = sum(xs[-k * 3:], Vector()) / (k * 3)
    sh = front.lerp(tip, 0.04)
    return sh, sh.lerp(tip, 0.36), sh.lerp(tip, 0.66), tip, vs
arm = bpy.data.armatures.new("rig")
ao = bpy.data.objects.new("rig", arm)
scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.edit_bones
def bone(name, head, tail, parent=None, up=(0, 0, 1)):
    b = eb.new(name); b.head = head; b.tail = tail
    b.align_roll(Vector(up))
    if parent: b.parent = eb[parent]
    return b
for n, (h, t) in SIT.items():
    bone(n, xf(h), xf(t), None if n == "body" else {"head": "neck2", "neck2": "neck"}.get(n, "body"))
WING = {}
for s, side in ((1, "L"), (-1, "R")):
    sh, el, wr, tip, vs = wing_pts(s)
    WING[side] = (sh, el, wr, tip)
    bone("sh." + side, sh, el, "body")
    bone("fa." + side, el, wr, "sh." + side)
    bone("hd." + side, wr, tip, "fa." + side)
    # лапка: від «стегна» до пальців
    fo = xf(FOOT[s] - FOOT_C + FOOT_C)   # FOOT already in sitting coords
    hip = xf(Vector((FOOT[s].x + 0.01, FOOT[s].y, 0.36)))
    ank = xf(Vector((FOOT[s].x + 0.01, FOOT[s].y, 0.255)))
    bone("leg." + side, hip, ank, "body", up=(1, 0, 0))
    bone("foot." + side, ank, xf(FOOT[s]), "leg." + side, up=(1, 0, 0))
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------- ваги ----------------
def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
IXF = XF.inverted()
# площина основи голови (сидячі координати, висота птаха 1): потилиця -> горло під дзьобом
NECK_A = (float(opt("--neck-ax", "-0.01")), float(opt("--neck-az", "0.80")))
NECK_B = (float(opt("--neck-bx", "0.28")), float(opt("--neck-bz", "0.70")))
LEG_TOP = float(opt("--leg-top", "0.30"))
def head_d(p):
    # знакова відстань над лінією NECK_A -> NECK_B у площині x-z (додатна — голова)
    ax, az = NECK_A; bx, bz = NECK_B
    tx, tz = bx - ax, bz - az; L = math.hypot(tx, tz)
    return ((p.x - ax) * (-tz) + (p.z - az) * tx) / L * (1 if tx > 0 else -1)
mv = me.vertices
side_attr = me.attributes["side"].data
SIDE = [a.value for a in side_attr]
WSEGV = [a.value for a in me.attributes["wseg"].data] if CLEAN else None
LPF = [a.value for a in me.attributes["lpfoot"].data] if "lpfoot" in me.attributes else None
print("wing verts", sum(1 for x in SIDE if x == 1), sum(1 for x in SIDE if x == -1))
G = {}
def vg(n):
    if n not in G: G[n] = bird.vertex_groups.new(name=n)
    return G[n]
for i, v in enumerate(mv):
    s = SIDE[i]
    p = IXF @ v.co              # сидячі координати
    w = {}
    lpf = LPF[i] if LPF else 0
    if lpf:
        # v13.1: власні лапи — жорсткі ваги: цівка на «leg», пальці й кігті на «foot»
        side = "L" if p.y > 0 else "R"
        w = {("leg." if lpf == 1 else "foot.") + side: 1.0}
    elif s != 0 and CLEAN:
        side = "L" if s > 0 else "R"
        w = {("sh.", "fa.", "hd.")[max(1, min(3, WSEGV[i])) - 1] + side: 1.0}
    elif s != 0:
        side = "L" if s > 0 else "R"
        sh, el, wr, tip = WING[side]
        ax = tip - sh; t = (v.co - sh).dot(ax) / ax.length_squared
        a = sstep(0.30, 0.42, t); b = sstep(0.60, 0.72, t)
        w["sh." + side] = 1 - a; w["fa." + side] = a - b; w["hd." + side] = b
    else:
        side = "L" if p.y > 0 else "R"
        # v10.1: голова — жорстка зона над похилою площиною «потилиця -> під дзьобом» (NECK_A -> NECK_B у сидячих x,z),
        # тож дзьоб, око й щоки йдуть разом із кісткою голови (раніше горизонтальний зріз лишав дзьоб на шиї/грудях).
        d = head_d(p)
        head = sstep(-0.085, 0.02, d) * sstep(-0.16, -0.1, p.x)   # v13.1: ширший перехід — без «шарніра» на великих гранях
        # v11: ширший і плавніший перехід тіло -> шия -> голова, розділений на дві кістки шиї
        nk = sstep(-0.21, -0.035, d) * sstep(-0.2, -0.05, p.x) * (1 - head)
        f2 = sstep(-0.12, -0.02, d)
        neck, neck2 = nk * (1 - f2), nk * f2
        tail = sstep(-0.33, -0.43, p.x) * (1 - sstep(0.46, 0.52, p.z))
        # лапи — лише тонкі «гомілки» нижче черева (раніше в зону лап потрапляв низ черева -> він «плив» зі стрибком)
        leg = 0.0
        if -0.2 < p.x < 0.16 and p.z < LEG_TOP:
            leg = 1 - sstep(LEG_TOP - 0.035, LEG_TOP, p.z)
        foot = leg * (1 - sstep(0.24, 0.262, p.z))
        leg -= foot
        chest = sstep(0.0, 0.09, p.x) * sstep(0.4, 0.48, p.z) * (1 - sstep(0.62, 0.7, p.z)) * 0.7 * (1 - leg - foot)
        rest = max(0.0, 1 - head - neck - tail - leg - foot - chest)
        w = {"head": head, "neck": neck, "neck2": neck2, "tail": tail, "leg." + side: leg, "foot." + side: foot, "chest": chest, "body": rest}
    # не більше 4 кісток на вершину, без крихітних ваг, сума = 1 (порожнє -> тіло)
    w = dict(sorted(((n, x) for n, x in w.items() if x >= 0.02), key=lambda kv: -kv[1])[:4])
    tot = sum(w.values())
    if tot <= 0: w = {"body": 1.0}; tot = 1.0
    for n, x in w.items():
        vg(n).add([i], x / tot, "REPLACE")
bird.parent = ao
mod = bird.modifiers.new("rig", "ARMATURE"); mod.object = ao
perch.parent = None

# ---------------- точки для коду (extras на вузлі rig, осі glTF Y-up) ----------------
def yup(v): return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]
ao["k3dPoints"] = json.dumps({
    "beakTip": ["head", yup(xf(beak))],
    "footL": ["foot.L", yup(xf(FOOT[1]))],
    "footR": ["foot.R", yup(xf(FOOT[-1]))],
})
ao["k3dPerch"] = json.dumps({"h": round(PERCH_DIM[2], 4), "rx": round(PERCH_DIM[0] / 2, 4), "rz": round(PERCH_DIM[1] / 2, 4)})

# ---------------- анімації ----------------
pbs = ao.pose.bones
for pb in pbs: pb.rotation_mode = "QUATERNION"
REST_Q = {b.name: b.matrix_local.to_3x3().to_quaternion() for b in arm.bones}
def qa(axis, ang): return Quaternion(Vector(axis).normalized(), ang)
def set_rot(name, q_arm):
    B = REST_Q[name]
    pbs[name].rotation_quaternion = B.inverted() @ q_arm @ B
def mir(q): return Quaternion((q.w, -q.x, q.y, -q.z))
def reset_pose():
    for pb in pbs:
        pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)

# Ліве крило в осях моделі. «Розкрите» = крутимо складене крило: спершу кладемо площиною (Rx -90°,
# верхній край стає переднім), потім розвертаємо кінчик убік (Rz -sweep). lift — змах угору навколо осі X.
def sh_q(lift, sweep, open_k=1.0, twist=0.0):
    return qa((1, 0, 0), lift) @ qa((0, 0, 1), -sweep * open_k) @ qa((1, 0, 0), (-math.pi / 2 + twist) * open_k)
# згин ліктя/кисті у системі складеного крила: Z ↔ «угору» розкритого крила, -Y ↔ «назад»
def seg_q(up, back=0.0): return qa((0, 0, 1), up) @ qa((0, 1, 0), back)
def wings(d):
    for side in "LR":
        for b in ("sh", "fa", "hd"):
            q = d[b]
            set_rot(f"{b}.{side}", q if side == "L" else mir(q))
SW = math.radians(80)
def glide_d(t):
    s = math.sin(2 * math.pi * t)
    return {"sh": sh_q(0.12 + 0.03 * s, SW), "fa": seg_q(0.04), "hd": seg_q(0.06 + 0.02 * s, -0.05)}
def flap_d(ph):
    up = max(0.0, -math.sin(ph))      # фаза підйому — крило трохи підгинається
    return {"sh": sh_q(0.12 + 0.72 * math.cos(ph), SW - 0.35 * up),
            "fa": seg_q(0.22 * math.cos(ph - 0.6), 0.25 * up),
            "hd": seg_q(0.3 * math.cos(ph - 1.1), 0.35 * up)}
def flare_d(ph):
    b = math.cos(ph)
    return {"sh": sh_q(0.55 + 0.25 * b, SW + 0.25, 1.0, 0.25), "fa": seg_q(0.1 + 0.08 * math.cos(ph - 0.6)),
            "hd": seg_q(0.16 + 0.15 * math.cos(ph - 1.0), -0.1)}
def tail_pose(p):
    set_rot("tail", qa((0, 1, 0), p))     # + — хвіст униз
smooth = lambda x: x * x * (3 - 2 * x)

def make_action(name, frames, fn, bones):
    act = bpy.data.actions.new(name)
    ao.animation_data_create(); ao.animation_data.action = act
    for f in range(frames + 1):
        reset_pose(); fn(f / frames)
        for n in bones:
            pbs[n].keyframe_insert("rotation_quaternion", frame=f, group=n)
            if n == "chest": pbs[n].keyframe_insert("scale", frame=f, group=n)
    for fc in act.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
    tr = ao.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 0, act); st.mute = True
    ao.animation_data.action = None
WB = [f"{b}.{s}" for s in "LR" for b in ("sh", "fa", "hd")]
HB = ["chest", "neck", "neck2", "head"]
scene.render.fps = 24

def f_flap(t):
    ph = 2 * math.pi * t
    wings(flap_d(ph)); tail_pose(-0.05 + 0.04 * math.sin(ph + 1.0))
make_action("flap", 24, f_flap, WB + ["tail"])
def f_glide(t):
    wings(glide_d(t)); tail_pose(-0.08 + 0.02 * math.sin(2 * math.pi * t))
make_action("glide", 48, f_glide, WB + ["tail"])
def f_flare(t):
    ph = 2 * math.pi * 2 * t
    wings(flare_d(ph)); tail_pose(0.35 + 0.04 * math.sin(ph))
make_action("flare", 24, f_flare, WB + ["tail"])
def f_fold(t):
    # 0 — розкрите (як glide), 1 — складене (bind). Спершу кінчик назад, потім крило лягає на бік.
    g = glide_d(0)
    a = smooth(min(1.0, t / 0.5)); b = smooth(max(0.0, (t - 0.45) / 0.55))
    sweep = SW * (1 - a) + 0.18 * a * (1 - b)
    lift = 0.12 * (1 - a) + 0.18 * a * (1 - b)
    d = {"sh": qa((1, 0, 0), lift) @ qa((0, 0, 1), -sweep) @ qa((1, 0, 0), -math.pi / 2 * (1 - b)),
         "fa": seg_q(0.04 * (1 - t)), "hd": seg_q(0.06 * (1 - t), -0.05 * (1 - t))}
    wings(d); tail_pose(-0.08 * (1 - smooth(t)))
make_action("fold", 24, f_fold, WB + ["tail"])
HEAD_UP = (math.sin(PB), 0, math.cos(PB))     # вертикаль голови в bind (тіло нахилене на -PB)
HEAD_FWD = (math.cos(PB), 0, -math.sin(PB))
def f_idle(t):
    ph = 2 * math.pi * t
    br = 1 + 0.02 * (0.5 - 0.5 * math.cos(2 * ph))
    pbs["chest"].scale = (br, br, br)
    set_rot("neck", qa(HEAD_UP, 0.025 * math.sin(ph))); set_rot("neck2", qa(HEAD_UP, 0.03 * math.sin(ph)))
    set_rot("head", qa(HEAD_FWD, 0.06 * math.sin(ph + 0.6)) @ qa(HEAD_UP, 0.14 * math.sin(ph * 2 + 0.3)))
make_action("idle", 96, f_idle, HB)
def f_peck(t):
    k = math.sin(math.pi * t) ** 2
    set_rot("neck", qa((0, 1, 0), 0.18 * k)); set_rot("neck2", qa((0, 1, 0), 0.17 * k))
    set_rot("head", qa((0, 1, 0), 0.45 * k))
make_action("peck", 24, f_peck, HB)
def balance_d(t, k=0.4):
    # «баланс» у стрибку: крила трохи відходять від тіла (напіврозкриті) і злегка тріпочуть
    s = math.sin(2 * math.pi * t)
    return {"sh": sh_q(0.1 + 0.07 * s, SW, k + 0.05 * s), "fa": seg_q(0.05 + 0.04 * math.sin(2 * math.pi * t - 0.7)),
            "hd": seg_q(0.08 + 0.06 * math.sin(2 * math.pi * t - 1.3), -0.04)}
def f_balance(t):
    wings(balance_d(t))
make_action("balance", 24, f_balance, WB)
reset_pose(); scene.frame_set(0)

# ---------------- текстура 1024 + експорт ----------------
for im in bpy.data.images:
    lim = TEX if (LOWPOLY <= 0 or im.name.startswith("lp-")) else 512   # v13: постамент (лише за ?perch=1) — легка текстура
    if max(im.size) > lim: im.scale(lim, lim)
if opt("--pose"):
    # швидкий перегляд пози для QA: --pose flap:0.25
    nm, tt = opt("--pose").split(":")
    ao.animation_data_clear()
    reset_pose(); {"flap": f_flap, "glide": f_glide, "flare": f_flare, "fold": f_fold, "peck": f_peck, "idle": f_idle, "balance": f_balance}[nm](float(tt))
if opt("--dbg"): exec(open(opt("--dbg")).read())
if opt("--render"):
    # QA: робочий рендер (workbench, текстура) кількох ракурсів: --render prefix --views "az,elev;az,elev"
    bpy.context.view_layer.update()
    sc = scene; sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "TEXTURE"
    sc.display.shading.show_cavity = False
    if opt("--colortype"):   # QA: напр. VERTEX для розфарбовки ваг (див. --dbg)
        sc.display.shading.color_type = opt("--colortype")
    sc.render.resolution_x = sc.render.resolution_y = int(opt("--res", "640"))
    sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new("w"); sc.world.color = (0.9, 0.62, 0.5)
    sc.display.shading.background_type = "WORLD"
    perch.hide_render = opt("--perch", "0") != "1"
    if opt("--perch", "0") == "1" and opt("--psamples"):
        bpy.context.view_layer.update(); perch.location.z -= min((perch.matrix_world @ Vector(c)).z for c in perch.bound_box) + perch.dimensions.z
    if opt("--pitch"): ao.rotation_euler = (0, -float(opt("--pitch")), 0)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens = 50
    if opt("--psamples"):
        # постер: Cycles, прозорий фон, м'яке студійне світло як у turnaround
        sc.render.engine = "CYCLES"; sc.cycles.samples = int(opt("--psamples")); sc.cycles.use_denoising = True
        sc.cycles.device = "CPU"; sc.render.film_transparent = True
        sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Base Contrast"
        sc.world.use_nodes = True
        bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1.0, 0.93, 0.85, 1); bg.inputs[1].default_value = 0.55
        for nm, loc, en, sz in (("key", (-3.0, 4.0, 5.0), 900, 3.5), ("fill", (4.0, 3.0, 2.0), 300, 4.0), ("rim", (1.5, -4.0, 4.0), 500, 3.0)):
            L = bpy.data.lights.new(nm, "AREA"); L.energy = en; L.size = sz
            lo = bpy.data.objects.new(nm, L); sc.collection.objects.link(lo); lo.location = loc
            lo.rotation_euler = (Vector((0, 0, 0.5)) - lo.location).to_track_quat("-Z", "Y").to_euler()
    ctr = Vector((0, 0, 0.25 * S)); dist = float(opt("--dist", "1.5")) * LENGTH
    if opt("--ctr"): ctr = Vector([float(x) for x in opt("--ctr").split(",")])   # QA: точка, на яку дивиться камера
    for k, vw in enumerate(opt("--views", "180,5").split(";")):
        az, el = [math.radians(float(x)) for x in vw.split(",")]
        cam.location = ctr + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
        cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = f"{opt('--render')}_{k}.png"; bpy.ops.render.render(write_still=True)
        # v11: де на кадрі лапки (для точного постера над «b»): частки ширини/висоти від лівого верхнього кута
        from bpy_extras.object_utils import world_to_camera_view
        bpy.context.view_layer.update()
        fw = sum(((ao.matrix_world @ ao.pose.bones["foot." + sd].tail) for sd in "LR"), Vector()) / 2
        fp = world_to_camera_view(sc, cam, fw)
        with open(f"{opt('--render')}_{k}.json", "w") as fj: json.dump({"x": fp.x, "y": 1 - fp.y}, fj)
    OUT = None
if OUT:
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS",
        export_force_sampling=True, export_frame_step=1, export_skins=True, export_def_bones=True,
        export_normals=True, export_texcoords=True, export_image_format="WEBP", export_image_quality=TEXQ,
        export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False, export_anim_slide_to_zero=True, export_reset_pose_bones=True,
        export_yup=True, export_apply=False, export_materials="EXPORT", export_extras=True, export_attributes=False)
    print("exported", OUT, os.path.getsize(OUT))
