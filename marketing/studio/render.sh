#!/bin/bash
# ./render.sh films/x.html out.mp4 [samples] [scale] [fps] [extra hyperframes flags...]   draft: 1 .5 15   final: 8 1 30
cd "$(dirname "$0")"; . ./env.sh; F=$1; O=$2; S=$(printf "%g" "${3:-1}"); K=$(printf "%g" "${4:-1}"); FPS=${5:-30}; shift 5 2>/dev/null
exec npx --no-install hyperframes render app -c "$F" -o "$O" --fps "$FPS" --workers "${WORKERS:-2}" --no-browser-gpu --player-ready-timeout "${PRODUCER_PLAYER_READY_TIMEOUT_MS:-180000}" --quality high --variables "{\"samples\":$S,\"scale\":$K}" "$@"
