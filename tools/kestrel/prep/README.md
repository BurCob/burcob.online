# Підготовка AI-моделі (v10)

`assets-src/kestrel-ai.glb` зроблено так (один раз, результат лежить у репозиторії):

1. TRELLIS (trellis-community/TRELLIS, image-to-3D з референсу), seed 7: ss/slat sampling steps 25, guidance 7.5/3.0, mesh_simplify 0.9, texture 2048.
2. `blender -b --factory-startup -P prep/clean.py -- raw.glb clean.glb 0 -0.300`: орієнтація (дзьоб +X, верх +Z), висота 1, відділення постаменту.
3. `blender ... -P prep/tex_out.py -- clean.glb tex.png`, потім `python prep/tex_clean.py tex.png tex-clean.png` (OpenCV: прибирає шум зі збереженням країв, трохи підтягує різкість згинів, м'яко коригує кольори під референс), потім `blender ... -P prep/tex_in.py -- clean.glb tex-clean.png assets-src/kestrel-ai.glb`.

Далі `./build.sh`: риг і кліпи (`rig_ai_kestrel.py`, текстура 2048), WebP q82, meshopt.
