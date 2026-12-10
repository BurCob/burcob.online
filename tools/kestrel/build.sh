#!/usr/bin/env bash
# Відтворювана збірка моделі: AI-модель (assets-src/kestrel-ai.glb) -> риг і кліпи в Blender -> meshopt/quantize -> assets/k3d/kestrel.glb
# BLENDER=/шлях/до/blender ./build.sh [--poster]
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
mkdir -p out
"$BLENDER" -b --factory-startup -P rig_ai_kestrel.py -- --in assets-src/kestrel-ai.glb --glb out/kestrel-raw.glb --tex 2048
npm run -s compress
if [[ "${1:-}" == "--poster" ]]; then
  # статичний постер (фолбек без WebGL / reduced motion): Cycles, прозорий фон, та сама поза, що в спокої на сайті
  # v12: ракурс 158 (як PERCH_L3 = PI+0.55 на десктопі). v11: без постаменту (птах сидить на літері «b»), ракурс 3/4 (до глядача) як у hero; лапки -> data-feet-x/y у <img>
  "$BLENDER" -b --factory-startup -P rig_ai_kestrel.py -- --in assets-src/kestrel-ai.glb --glb "" \
    --render out/poster --views "158,6" --res 1400 --dist 1.6 --perch 0 --pitch 0.72 --psamples 64
  python3 - <<'PY'
import json
from PIL import Image
im = Image.open('out/poster_0.png'); f = json.load(open('out/poster_0.json'))
W0, H0 = im.size; bb = im.getbbox(); im = im.crop(bb)
fx = (f['x'] * W0 - bb[0]) / im.size[0]; fy = (f['y'] * H0 - bb[1]) / im.size[1]
w = 640; im = im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS)
im.save('../../assets/k3d/kestrel-poster.webp', quality=86, method=6)
json.dump({'w': im.size[0], 'h': im.size[1], 'feet_x': round(fx, 4), 'feet_y': round(fy, 4)}, open('out/poster.json', 'w'))
print('poster', im.size, 'feet', round(fx, 4), round(fy, 4))
PY
fi
ls -l ../../assets/k3d/
