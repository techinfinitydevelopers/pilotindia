#!/usr/bin/env bash
# 2026-12-07: AI-upscale the soft "Areas of application" photos (Real-ESRGAN x4plus on the GPU).
# Originals are NOT touched; HD copies go to pilotindia-clone/assets/img/hd/<name>.jpg (long side max 800 px).
# Run from the repo root:  bash tools/upscale-areas.sh
set -e
cd "$(dirname "$0")/.."
IMG=pilotindia-clone/assets/img; OUT=$IMG/hd; TMP=tools/esrgan/tmp
mkdir -p "$OUT" "$TMP"
while read -r n; do
  n="${n%$''}"; [ -z "$n" ] && continue
  python -c "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');bg=Image.new('RGBA',im.size,(255,255,255,255));Image.alpha_composite(bg,im).convert('RGB').save(sys.argv[2])" "$IMG/$n" "$TMP/in.png"
  tools/esrgan/realesrgan-ncnn-vulkan.exe -i "$TMP/in.png" -o "$TMP/out.png" -n realesrgan-x4plus >/dev/null 2>&1
  python -c "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;s=min(1,800/max(w,h));im=im.resize((round(w*s),round(h*s)),Image.LANCZOS) if s<1 else im;im.save(sys.argv[2],quality=92,subsampling=0)" "$TMP/out.png" "$OUT/${n%.*}.jpg"
  echo "ok $n"
done < tools/esrgan/list.txt
rm -rf "$TMP"; echo "done: $(ls "$OUT" | wc -l) files in $OUT"
