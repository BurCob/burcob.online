# v13: low-poly «орігамі» з TRELLIS-меша.
#  1) зварюємо UV-шви, decimate (collapse) до ~target граней, planar dissolve, тріангуляція, плоскі нормалі;
#  2) нова UV-розгортка, запікання кольору оригінальної текстури (Cycles, selected-to-active);
#  3) кожна грань — однотонна: медіана її текселів, «прилипання» до палітри (k-means), легка варіація тону;
#  4) «наклейки»: темні плями, око, маска — лишаються різкими поверх однотонних граней (поріг + морфологічна чистка).
import bpy, bmesh, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

VGF = 1.0
KEEP_FEET = 0.9; KEEP_HEAD = 0.5
EYE_R = 0.021
# v13.1: лапи — власна чиста геометрія (у «сидячих» координатах, висота птаха 1)
FEET = True
FEET_CUT = 0.262          # грані оригіналу нижче — геть (розірвані пальці після спрощення)
FZ = 0.189                # рівень підошви (як мінімум z оригінальних пальців)
FOOT_COL = {"foot": (0.90, 0.64, 0.22), "foot2": (0.80, 0.55, 0.17), "claw": (0.12, 0.10, 0.09)}
FEET_INFO = {}
DEC_R = 1
DEC_ELONG = 3.2; DEC_MAXPX = 1500
EYE_COL = {"pupil": (0.03, 0.025, 0.025), "ring": (0.93, 0.66, 0.16)}


WELD0 = 6e-4   # v13.1: ширше зварювання — закриває мікрощілини оригіналу (на шиї)
LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

def raster_ids(tris, S):
    """tris: (n,3,2) у пікселях -> карта id грані (S,S), -1 поза гранями"""
    F = -np.ones((S, S), np.int32); W1 = np.zeros((S, S), np.float32); W2 = np.zeros((S, S), np.float32)
    ys, xs = np.mgrid[0:S, 0:S]; P = np.stack([xs + 0.5, ys + 0.5], -1)
    for i, t in enumerate(tris):
        x0, y0 = np.floor(t.min(0)).astype(int); x1, y1 = np.ceil(t.max(0)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S), min(y1, S)
        if x1 <= x0 or y1 <= y0: continue
        p = P[y0:y1, x0:x1]; a, b, c = t
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        w1 = ((p[..., 0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[..., 1] - a[1])) / d
        w2 = ((b[0] - a[0]) * (p[..., 1] - a[1]) - (p[..., 0] - a[0]) * (b[1] - a[1])) / d
        m = (w1 >= -0.02) & (w2 >= -0.02) & (w1 + w2 <= 1.02)
        sub = F[y0:y1, x0:x1]; sub[m] = i
        W1[y0:y1, x0:x1][m] = np.clip(w1[m], 0, 1); W2[y0:y1, x0:x1][m] = np.clip(w2[m], 0, 1)
    return F, W1, W2

def dilate_fill(T, mask, it=12):
    T = T.copy(); m = mask.copy()
    for _ in range(it):
        acc = np.zeros_like(T); cnt = np.zeros(m.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            mm = np.roll(m, (dy, dx), (0, 1)); acc += np.roll(T, (dy, dx), (0, 1)) * mm[..., None]; cnt += mm
        new = (~m) & (cnt > 0)
        T[new] = acc[new] / cnt[new][:, None]; m = m | new
    return T

def lowpoly(obj, target=1400, planar_deg=3.0, palette_k=12, pal_mix=0.8, S=2048, dark_t=0.17, decal_min=3, seed=3, tone=0.04):
    me = obj.data
    mat0 = me.materials[0]
    bw = bmesh.new(); bw.from_mesh(me); bmesh.ops.remove_doubles(bw, verts=bw.verts[:], dist=WELD0); bw.to_mesh(me); bw.free(); me.update()
    img0 = [n.image for n in mat0.node_tree.nodes if n.type == "TEX_IMAGE"][0]
    W, H = img0.size
    px = np.array(img0.pixels[:], dtype=np.float32).reshape(H, W, 4)[:, :, :3]
    hi = bmesh.new(); hi.from_mesh(me); bmesh.ops.triangulate(hi, faces=hi.faces[:])
    hi.faces.ensure_lookup_table(); huv = hi.loops.layers.uv.active
    bvh = BVHTree.FromBMesh(hi)
    HV = [[l.vert.co.copy() for l in f.loops] for f in hi.faces]
    HU = [[Vector((l[huv].uv.x, l[huv].uv.y, 0)) for l in f.loops] for f in hi.faces]
    def col_at(p):
        loc, nrm, fi, d = bvh.find_nearest(p)
        a, b, c = HV[fi]; ua, ub, uc = HU[fi]
        uv = barycentric_transform(loc, a, b, c, ua, ub, uc)
        x = min(W - 1, max(0, int(uv.x * (W - 1) + 0.5))); y = min(H - 1, max(0, int(uv.y * (H - 1) + 0.5)))
        return px[y, x]
    # око: найтемніша пляма на голові з кожного боку (до спрощення)
    eyes = {}
    for sd in (1, -1):
        pts = []; nrm = Vector()
        for f in hi.faces:
            c = f.calc_center_median()
            if 0.17 < c.x < 0.28 and c.z > 0.81 and c.y * sd > 0.03:
                if col_at(c) @ LUM < 0.06: pts.append(c); nrm += f.normal
        if pts:
            eyes[sd] = (sum(pts, Vector()) / len(pts), nrm.normalized())
    print("eyes", {k: (tuple(round(x, 3) for x in v[0]), len(v)) for k, v in eyes.items()})
    # ваги для decimate: лапки й голова (дзьоб, око) — щільніше, решта — великі аркуші
    vg = obj.vertex_groups.new(name="lp_keep")
    for v in me.vertices:
        c = v.co
        w = 0.0
        if c.z < 0.27 and -0.25 < c.x < 0.2: w = KEEP_FEET
        elif c.z > 0.74 and c.x > 0.12: w = KEEP_HEAD
        if w > 0: vg.add([v.index], w, "REPLACE")
    src = me.copy()
    ratio = target / len(me.polygons)
    for it in range(8):
        obj.data = src.copy()
        m = obj.modifiers.new("dec", "DECIMATE"); m.decimate_type = "COLLAPSE"; m.ratio = ratio; m.use_collapse_triangulate = True
        m.vertex_group = "lp_keep"; m.invert_vertex_group = True; m.vertex_group_factor = VGF
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="dec")
        nf = len(obj.data.polygons)
        if nf <= target * 1.08: break
        ratio *= target / nf * 0.97
    print("decimate ratio", ratio, "faces", nf)
    g0 = obj.vertex_groups.get("lp_keep")
    if g0: obj.vertex_groups.remove(g0)
    bm = bmesh.new(); bm.from_mesh(obj.data)
    swl = bm.faces.layers.int.get("lpsw") or bm.faces.layers.int.new("lpsw")   # v14.1: шар заздалегідь (новий шар робить старі посилання на грані недійсними)
    if planar_deg > 0:
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(planar_deg), verts=bm.verts[:], edges=bm.edges[:], delimit=set())
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")
    for f in bm.faces: f.smooth = False
    # v13.1: зашиваємо дірки тіла (щілини на шиї), вирізаємо розірвані пальці й ставимо свої лапи
    side_l = bm.verts.layers.int.get("side")
    def body(v): return side_l is None or v[side_l] == 0
    foot_faces = {"foot": [], "foot2": [], "claw": []}
    lf = bm.verts.layers.int.get("lpfoot") or bm.verts.layers.int.new("lpfoot")
    if FEET:
        dele = [f for f in bm.faces if all(body(v) for v in f.verts)
                and (lambda c: c.z < FEET_CUT and -0.17 < c.x < 0.15 and abs(c.y) < 0.21)(f.calc_center_median())]
        bmesh.ops.delete(bm, geom=dele, context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        print("feet: removed faces", len(dele))
    bv = [v for v in bm.verts if body(v)]
    bmesh.ops.remove_doubles(bm, verts=bv, dist=0.0015)
    bnd = [e for e in bm.edges if e.is_boundary and all(body(v) for v in e.verts)]
    filled = bmesh.ops.holes_fill(bm, edges=bnd, sides=64)["faces"]
    bmesh.ops.triangulate(bm, faces=filled)
    for f in bm.faces: f.smooth = False
    print("holes filled", len(filled), "boundary left", sum(1 for e in bm.edges if e.is_boundary and all(body(v) for v in e.verts)))
    if FEET:
        def ring(c, ax, r, N=4, rot=0.0, up=Vector((0, 0, 1))):
            ax = ax.normalized(); u = up - ax * up.dot(ax)
            if u.length < 1e-6: u = Vector((1, 0, 0)) - ax * ax.x
            u.normalize(); w = ax.cross(u)
            vs = [bm.verts.new(c + (u * math.cos(rot + 2 * math.pi * k / N) + w * math.sin(rot + 2 * math.pi * k / N)) * r) for k in range(N)]
            return vs
        def bridge(a, b, key):
            out = []
            for k in range(len(a)):
                f = bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k])); out.append(f)
            foot_faces[key] += out
            return out
        def cap(rg, key):
            f = bm.faces.new(rg); foot_faces[key].append(f)
        def cone(rg, tip, key):
            t = bm.verts.new(tip)
            for k in range(len(rg)):
                foot_faces[key].append(bm.faces.new((rg[k], rg[(k + 1) % len(rg)], t)))
            return t
        for sd in (1, -1):
            fpx, fpy = -0.006, 0.07 * sd
            pad = Vector((fpx, fpy, FZ + 0.0145))
            FEET_INFO[sd] = Vector((fpx, fpy, FZ))
            # цівка: три кільця (стегно в тілі -> «щиколотка» -> над пальцями)
            r0 = ring(Vector((fpx - 0.012, fpy, 0.315)), Vector((0.01, 0, -1)), 0.019, 6)
            r1 = ring(Vector((fpx - 0.004, fpy, 0.255)), Vector((0.05, 0, -1)), 0.0165, 6)
            r2 = ring(Vector((fpx, fpy, FZ + 0.022)), Vector((0.05, 0, -1)), 0.016, 6)
            cap(list(reversed(r0)), "foot2"); bridge(r0, r1, "foot2"); bridge(r1, r2, "foot2"); cap(r2, "foot2")
            for v in r0 + r1: v[lf] = 1
            for v in r2: v[lf] = 2
            # пальці: три вперед, один назад; ромбоподібний перетин (гребінь угорі), кіготь — темна піраміда
            for ang, L in ((-24, 0.088), (3, 0.108), (29, 0.084), (178, 0.058)):
                a = math.radians(ang); d = Vector((math.cos(a), math.sin(a) * sd, 0))
                b0 = pad + d * 0.004
                m = Vector((pad.x + d.x * L * 0.55, pad.y + d.y * L * 0.55, FZ + 0.0095))
                t = Vector((pad.x + d.x * L, pad.y + d.y * L, FZ + 0.0062))
                ra = ring(b0, d, 0.0145, 4, math.pi / 4); rb = ring(m, d, 0.0115, 4, math.pi / 4); rc = ring(t, d, 0.0075, 4, math.pi / 4)
                cap(list(reversed(ra)), "foot"); bridge(ra, rb, "foot"); bridge(rb, rc, "foot")
                tip = cone(rc, Vector((t.x + d.x * 0.02, t.y + d.y * 0.02, FZ + 0.0008)), "claw")
                for v in ra + rb + rc: v[lf] = 2
                tip[lf] = 3
        newf = [f for k in foot_faces for f in foot_faces[k]]
        bmesh.ops.recalc_face_normals(bm, faces=newf)
        tri = bmesh.ops.triangulate(bm, faces=newf)
        # після тріангуляції — ті самі ключі за кольором: перерахунок за центром (кіготь — нижче/далі за кінчик)
        tf = tri["faces"]
        for k in foot_faces: foot_faces[k] = []
        for f in tf:
            f.smooth = False
            lvl = [v[lf] for v in f.verts]
            if 3 in lvl: foot_faces["claw"].append(f)
            elif all(x >= 2 for x in lvl): foot_faces["foot"].append(f)
            else: foot_faces["foot2"].append(f)
        print("feet faces", {k: len(v) for k, v in foot_faces.items()})
    eye_faces = {"pupil": [], "ring": []}
    if EYE_R > 0 and eyes:
        bm.faces.ensure_lookup_table(); lbvh = BVHTree.FromBMesh(bm)
        for sd, (c, n) in eyes.items():
            n = (n + Vector((0, sd * 0.6, 0))).normalized()
            hit = lbvh.ray_cast(c + n * 0.08, -n, 0.2)
            if hit[0] is None: continue
            o = hit[0] + hit[1] * 0.0035; nn = hit[1]
            t1 = nn.cross(Vector((0, 0, 1))).normalized(); t2 = nn.cross(t1).normalized()
            K = 8
            ctr = bm.verts.new(o)
            inner = [bm.verts.new(o + (t1 * math.cos(2 * math.pi * k / K) + t2 * math.sin(2 * math.pi * k / K)) * EYE_R * 0.58) for k in range(K)]
            outer = [bm.verts.new(o - nn * 0.0012 + (t1 * math.cos(2 * math.pi * (k + 0.5) / K) + t2 * math.sin(2 * math.pi * (k + 0.5) / K)) * EYE_R) for k in range(K)]
            for k in range(K):
                a, b = inner[k], inner[(k + 1) % K]
                f = bm.faces.new((ctr, a, b) if sd < 0 else (ctr, b, a)); f.smooth = False; eye_faces["pupil"].append(f)
                f = bm.faces.new((a, outer[k], b) if sd < 0 else (b, outer[k], a)); f.smooth = False; eye_faces["ring"].append(f)
                c2 = inner[(k + 1) % K]; f = bm.faces.new((c2, outer[k], outer[(k + 1) % K]) if sd < 0 else (outer[(k + 1) % K], outer[k], c2)); f.smooth = False; eye_faces["ring"].append(f)
            for f in eye_faces["pupil"] + eye_faces["ring"]:
                if f.normal.dot(nn) < 0: f.normal_flip()
        bm.normal_update()
    # v14.1: свотчі ока/лап — атрибутом грані (а не індексами): validate() видаляє биті грані й зсуває індекси,
    # через що кольори лап/ока падали на випадкові грані голови
    SWK = ["pupil", "ring", "foot", "foot2", "claw"]
    swl = bm.faces.layers.int.get("lpsw")
    for f in bm.faces: f[swl] = 0
    for k, v in list(eye_faces.items()) + list(foot_faces.items()):
        for f in v:
            if f.is_valid: f[swl] = SWK.index(k) + 1
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
    nf0 = len(obj.data.polygons)
    print("mesh validate fixed:", obj.data.validate(verbose=False, clean_customdata=False), nf0, "->", len(obj.data.polygons))
    swa = obj.data.attributes.get("lpsw")
    eye_idx = {k: [] for k in SWK}
    for i, d in enumerate(swa.data):
        if d.value: eye_idx[SWK[d.value - 1]].append(i)
    obj.data.attributes.remove(swa)
    print("swatch faces", {k: len(v) for k, v in eye_idx.items()})
    # UV-розгортка (кожен «аркуш» — окремий острів)
    for o in bpy.context.scene.objects: o.select_set(False)
    obj.select_set(True); bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(40), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    uvd = obj.data.uv_layers.active.data
    for l in uvd: l.uv = (l.uv[0] * 0.97, l.uv[1] * 0.97)
    SW = {"pupil": (0.2, 0.99), "ring": (0.4, 0.99), "foot": (0.55, 0.99), "foot2": (0.65, 0.99), "claw": (0.75, 0.99)}
    for k, idx in eye_idx.items():
        for fi in idx:
            for li in obj.data.polygons[fi].loop_indices: uvd[li].uv = SW[k]
    # «запікання» кольору з оригіналу: тексель -> точка на low-poly грані -> найближча точка оригіналу -> його UV -> колір
    bake = bpy.data.images.new("lp-faces", S, S, alpha=False); bake.colorspace_settings.name = img0.colorspace_settings.name
    mat = mat0.copy(); mat.name = "kestrel-paper"; obj.data.materials[0] = mat
    nt = mat.node_tree; tn = [n for n in nt.nodes if n.type == "TEX_IMAGE"][0]; tn.image = bake
    me = obj.data; uvl = me.uv_layers.active.data
    tris = np.array([[uvl[li].uv[:] for li in p.loop_indices] for p in me.polygons], np.float32) * S
    F, W1, W2 = raster_ids(tris, S)
    inside = F >= 0
    P3 = np.array([[me.vertices[me.loops[li].vertex_index].co[:] for li in p.loop_indices] for p in me.polygons], np.float32)
    ii = np.nonzero(inside); fi = F[ii]; w1 = W1[ii]; w2 = W2[ii]
    pts = P3[fi, 0] * (1 - w1 - w2)[:, None] + P3[fi, 1] * w1[:, None] + P3[fi, 2] * w2[:, None]
    B = np.zeros((S, S, 3), np.float32)
    cols = np.zeros((len(pts), 3), np.float32)
    for k, p in enumerate(pts): cols[k] = col_at(Vector(p))
    B[ii] = cols
    # карта граней
    n = len(me.polygons)
    fid = F[inside]; col = B[inside]
    order = np.argsort(fid, kind="stable"); fs = fid[order]; cs = col[order]
    starts = np.searchsorted(fs, np.arange(n)); ends = np.searchsorted(fs, np.arange(n), side="right")
    fc = np.zeros((n, 3), np.float32)
    for i in range(n):
        c = cs[starts[i]:ends[i]]
        if len(c): fc[i] = np.median(c, 0)
    # палітра
    if palette_k:
        rng = np.random.default_rng(seed)
        C = fc[rng.choice(n, palette_k, replace=False)].copy()
        for it in range(30):
            lab = ((fc[:, None, :] - C[None]) ** 2).sum(2).argmin(1)
            for k in range(palette_k):
                if (lab == k).any(): C[k] = np.median(fc[lab == k], 0)
        own = fc @ LUM; pl = C[lab] @ LUM
        snap = C[lab] * pal_mix + fc * (1 - pal_mix)
        # легка варіація тону між сусідніми аркушами, як у різних шматків паперу
        jit = 1 + tone * (rng.random(n) * 2 - 1)
        fc = np.clip(snap * jit[:, None], 0, 1)
    T = np.zeros((S, S, 3), np.float32); T[inside] = fc[fid]
    # наклейки: темні тексели всередині світлих граней (плями, зіниця, маска)
    lumB = B @ LUM; lumF = np.zeros((S, S), np.float32); lumF[inside] = (fc @ LUM)[fid]
    dec = inside & (lumB < dark_t) & (lumF > dark_t + 0.08)
    # морфологічна чистка: прибрати поодинокі тексели (відкриття 3x3)
    def er(m): return m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    def di(m): return m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    for _ in range(decal_min // 2): dec = er(dec)
    for _ in range(decal_min // 2): dec = di(dec)
    dec &= inside
    # згладжений контур наклейок (без «драбинки» текселів) + м'який край
    def blur(a, r):
        for ax in (0, 1):
            acc = np.zeros_like(a)
            for d in range(-r, r + 1): acc += np.roll(a, d, ax)
            a = acc / (2 * r + 1)
        return a
    mf = blur(blur(dec.astype(np.float32), DEC_R), DEC_R)
    keep = (mf > 0.45) & inside
    # лишаємо «плями» (компактні), прибираємо довгі тонкі смуги (темні шви/краї пір'я з текстури)
    ys, xs = np.nonzero(keep); lab = -np.ones(keep.shape, np.int32); comps = []
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0] >= 0: continue
        cid = len(comps); st = [(y0, x0)]; lab[y0, x0] = cid; pts = []
        while st:
            y, x = st.pop(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < S and 0 <= xx < S and keep[yy, xx] and lab[yy, xx] < 0:
                    lab[yy, xx] = cid; st.append((yy, xx))
        comps.append(pts)
    alpha = np.zeros(keep.shape, np.float32); nk = 0
    for pts in comps:
        a = np.array(pts, np.float32); n_ = len(a)
        if n_ < 6: continue
        cov = np.cov((a - a.mean(0)).T) if n_ > 2 else np.eye(2)
        ev = np.linalg.eigvalsh(cov); el = math.sqrt(max(ev[1], 1e-6) / max(ev[0], 1e-3))
        if el < DEC_ELONG and n_ < DEC_MAXPX:
            alpha[a[:, 0].astype(int), a[:, 1].astype(int)] = 1; nk += 1
    print("decals kept", nk, "of", len(comps))
    dk = np.median(B[dec], 0) if dec.any() else np.array([0.08, 0.07, 0.07])
    a3 = (alpha * 0.9)[..., None]
    T = T * (1 - a3) + (T * 0.2 + dk * 0.8) * a3
    T = dilate_fill(T, inside, 6)
    for k, (u, v) in SW.items():
        x, y = int(u * S), int(v * S); r = max(4, S // 128)
        T[y - r:y + r, x - r:x + r] = {**EYE_COL, **FOOT_COL}[k]
    out = np.ones((S, S, 4), np.float32); out[:, :, :3] = T
    bake.pixels[:] = out.ravel(); bake.pack()
    tn.interpolation = "Linear"
    print("lowpoly faces", n, "verts", len(me.vertices), "decal px", int(dec.sum()))
    return fc
