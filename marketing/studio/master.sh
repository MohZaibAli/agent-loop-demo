#!/bin/bash
# master.sh name poster_time : loudness for social (about -16 LUFS, peaks under -1.5 dB), fast start, plus a poster frame. Reads final/, writes out/
cd "$(dirname "$0")"; I=$(ffmpeg -hide_banner -nostats -i final/$1.mp4 -af ebur128 -f null - 2>&1 | grep ' I: ' | tail -1 | awk '{print $2}'); G=$(python3 -c "print(round(min(12,-16-($I)),2))")
ffmpeg -y -v error -i final/$1.mp4 -c:v copy -af "volume=${G}dB,alimiter=limit=0.82:attack=2:release=60:level=disabled" -c:a aac -b:a 192k -movflags +faststart out/$1.mp4 && ffmpeg -y -v error -ss $2 -i final/$1.mp4 -frames:v 1 -q:v 3 out/$1.jpg
echo "$1 was $I LUFS, gain $G dB, now $(ffmpeg -hide_banner -nostats -i out/$1.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E ' I: |Peak:' | tail -2 | tr -s ' ' | tr '\n' ' ')"; ls -la out/$1.mp4 | awk '{print $5}'
