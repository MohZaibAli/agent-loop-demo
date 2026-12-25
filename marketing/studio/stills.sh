#!/bin/bash
cd "$(dirname "$0")"; P=${PYTHON:-python3}; mkdir -p out/stills out/posters ../campaign/page/stills ../campaign/page/posters
for a in 01:3.5 02:4.8 03:4.4 04:3.3 05:4.1 06:4.15 07:6.2 08:7 09:3 10:6.2 11:5.8 12:7.4; do w=${a%%:*}; t=${a##*:}
 node still.cjs films/w$w-still.html out/stills/w$w.png --at 0 --w 1080 --h 1350 --samples 12 --scale 1 | grep -vE 'ready|frame'
 node still.cjs films/w$w.html out/posters/w$w.png --at $t --samples 10 --scale .6667 | grep -vE 'ready|frame'; echo done $w; done
$P -c "
from PIL import Image
for i in range(1,13):
    n=f'{i:02d}'
    a=Image.open(f'out/stills/w{n}.png').convert('RGB'); print(n,a.size); a.save(f'../campaign/page/stills/w{n}.jpg',quality=90,subsampling=0)
    Image.open(f'out/posters/w{n}.png').convert('RGB').resize((540,960),Image.LANCZOS).save(f'../campaign/page/posters/w{n}.jpg',quality=86)
"
