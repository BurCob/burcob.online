# replace the (single) texture of a glb with a png and re-export
import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
new = bpy.data.images.load(a[1])
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type == "TEX_IMAGE": n.image = new
bpy.ops.export_scene.gltf(filepath=a[2], export_format="GLB", export_image_format="WEBP", export_image_quality=92, export_apply=True, export_yup=True)
