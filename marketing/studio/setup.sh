#!/bin/bash
# Installs the renderer, copies three.js next to the films and rebuilds the sounds. Needs Node 22.19+, ffmpeg, and Python 3 with numpy and scipy.
set -e; cd "$(dirname "$0")"; . ./env.sh
npm install --ignore-scripts --no-audit --no-fund
mkdir -p app/lib/addons app/audio final out locks
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js app/lib/
cp -r node_modules/three/examples/jsm/{geometries,loaders,environments,utils,lights,curves} app/lib/addons/
if [ ! -f app/audio/end_chord.wav ]; then (cd ../sound && "${PYTHON:-python3}" make.py); cp ../sound/wav/*.wav app/audio/; fi
echo "Ready. Try: node still.cjs films/w04.html /tmp/w04.png --at 0.4,2,3.3,6 --samples 4 --scale .3"
