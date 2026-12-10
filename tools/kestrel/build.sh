#!/usr/bin/env bash
# Відтворювана збірка моделі: Blender -> GLB -> meshopt/quantize -> assets/k3d/kestrel.glb
# BLENDER=/шлях/до/blender ./build.sh [--poster]
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
mkdir -p out
"$BLENDER" -b --factory-startup -P build_kestrel.py -- --glb out/kestrel-raw.glb
npm run -s compress
if [[ "${1:-}" == "--poster" ]]; then
  "$BLENDER" -b --factory-startup -P build_kestrel.py -- --render out/poster.png --view poster --block 1 --samples 96 --w 1700 --h 1700 --lens 62 --cam 1.0,7.6,1.1 --tgt -0.2,0,-0.42
  python3 -c "from PIL import Image; im=Image.open('out/poster.png'); im=im.crop(im.getbbox()); im.save('../../assets/k3d/kestrel-poster.webp', quality=86, method=6)"
fi
ls -l ../../assets/k3d/
