# blender -b --factory-startup -P clean.py -- in.glb out.glb rotZdeg cutZ(raw) [texsize]
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index("--") + 1:]
src, dst, rz, cut = a[0], a[1], float(a[2]), float(a[3])
tex = int(a[4]) if len(a) > 4 else 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for p in list(bpy.context.scene.objects):
    if p != o and p.type != "MESH": bpy.data.objects.remove(p)
me = o.data
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0015)
# orientation: beak -> +X, up +Z
bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector(), matrix=Matrix.Rotation(math.radians(rz), 3, "Z"))
zs = [v.co.z for v in bm.verts]; zmin, zmax = min(zs), max(zs)
H = zmax - zmin
# perch footprint centre (verts below the cut)
low = [v.co for v in bm.verts if v.co.z < cut]
cx = sum(v.x for v in low) / len(low); cy = sum(v.y for v in low) / len(low)
s = 1.0 / H
for v in bm.verts:
    v.co = Vector(((v.co.x - cx) * s, (v.co.y - cy) * s, (v.co.z - zmin) * s))
cutn = (cut - zmin) * s
bm.to_mesh(me); bm.free()
me.shade_smooth()
try:
    me.set_sharp_from_angle(angle=math.radians(28))
except Exception as e: print("sharp", e)
# split perch
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
base = sorted([v.co.copy() for v in me.vertices if v.co.z < 0.03], key=lambda c: c.x)
# split off the tail tip: break at the largest gap along X, keep the bigger cluster
gaps = [(base[i + 1].x - base[i].x, i) for i in range(len(base) - 1)]
g, gi = max(gaps)
if g > 0.03:
    A, Bc = base[:gi + 1], base[gi + 1:]
    base = A if len(A) > len(Bc) else Bc
bx0 = min(v.x for v in base) - 0.01; bx1 = max(v.x for v in base) + 0.01
by0 = min(v.y for v in base) - 0.01; by1 = max(v.y for v in base) + 0.01
pcx = (bx0 + bx1) / 2; pcy = (by0 + by1) / 2
for v in me.vertices: v.co.x -= pcx; v.co.y -= pcy
bx0 -= pcx; bx1 -= pcx; by0 -= pcy; by1 -= pcy
print("perch footprint", round(bx0, 3), round(bx1, 3), round(by0, 3), round(by1, 3))
n = 0
for p in me.polygons:
    c = p.center
    p.select = c.z < cutn - 0.004 and bx0 < c.x < bx1 and by0 < c.y < by1
    n += p.select
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="SELECTED"); bpy.ops.object.mode_set(mode="OBJECT")
objs = [x for x in bpy.context.scene.objects if x.type == "MESH"]
bird = o; perch = [x for x in objs if x != o][0]
bird.name = "kestrel"; perch.name = "perch"
bird.data.name = "kestrel"; perch.data.name = "perch"
for im in bpy.data.images:
    if max(im.size) > tex: im.scale(tex, tex)
def tris(x): return sum(len(p.vertices) - 2 for p in x.data.polygons)
print("TRIS bird", tris(bird), "perch", tris(perch), "cutn", round(cutn, 4), "perch faces", n)
bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_image_format="WEBP", export_image_quality=88,
                          export_apply=True, export_yup=True)
print("EXPORTED", dst)
