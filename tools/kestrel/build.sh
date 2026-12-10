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
  "$BLENDER" -b --factory-startup -P rig_ai_kestrel.py -- --in assets-src/kestrel-ai.glb --glb "" \
    --render out/poster --views "190,6" --res 1400 --dist 1.6 --perch 1 --pitch 0.72 --psamples 64
  python3 -c "from PIL import Image; im=Image.open('out/poster_0.png'); im=im.crop(im.getbbox()); w=640; im=im.resize((w, round(im.size[1]*w/im.size[0])), Image.LANCZOS); im.save('../../assets/k3d/kestrel-poster.webp', quality=86, method=6); print('poster', im.size)"
fi
ls -l ../../assets/k3d/
