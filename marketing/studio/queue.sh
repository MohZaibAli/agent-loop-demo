#!/bin/bash
# renders finals one after another at low priority. queue.txt: one "film samples scale" per line; finished lines move to done.txt
cd "$(dirname "$0")"; export HYPERFRAMES_RENDER_LOCK_DIR=$PWD/locks WORKERS=1 HF_DE_STALL_MS=1200000 PRODUCER_PAGE_UNRESPONSIVE_TIMEOUT_MS=600000 PRODUCER_PLAYER_READY_TIMEOUT_MS=600000 PRODUCER_PUPPETEER_PROTOCOL_TIMEOUT_MS=900000
while true; do L=$(grep -m1 . queue.txt 2>/dev/null) || break; sed -i '0,/./{/./d}' queue.txt; set -- $L; T=$(date +%s)
 ./render.sh films/$1.html ../studio/final/$1.mp4 "$2" "$3" 24 > final/$1.log 2>&1; echo "$1 exit=$? $(( $(date +%s)-T ))s $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 final/$1.mp4 2>&1)" >> done.txt; done; echo queue empty; cat done.txt
