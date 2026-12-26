#!/bin/bash
# ./ending.sh w01 ... : redraws only a film's ending, rebuilds its sound, and joins it to the frames that did not change
cd "$(dirname "$0")"; . ./env.sh; export HYPERFRAMES_RENDER_LOCK_DIR=$PWD/locks_a; mkdir -p locks_a ends final_switch
for w in "$@"; do T=$(date +%s); read e D N < <(python3 -c "import json;p=json.load(open('endings.json'))['$w'];print(p['end'],p['D'],p['N'])"); i0=$(python3 -c "import math;print(math.ceil(($e+.32)*24-1e-6))"); last=$(python3 -c "print(round($N*24)-1)")
 case $w in w03|w12) H=;ST=;; w06) H=;ST=$(python3 -c "print($e+.55)");; *) H=$(python3 -c "print($e+.62)");ST=;; esac
 node frames.cjs $w $((i0-1)) $last ends/$w "$H" "$ST" || { echo "$w FAILED frames"; continue; }
 WORKERS=1 ./render.sh films/_a_$w.html ../studio/ends/$w-sound.mp4 1 1 24 > ends/$w-sound.log 2>&1 || { echo "$w FAILED sound"; continue; }
 ffmpeg -y -v error -i final/$w.mp4 -framerate 24 -start_number $i0 -i ends/$w/%04d.png -i ends/$w-sound.mp4 -filter_complex "[0:v]trim=end_frame=$i0,setpts=PTS-STARTPTS,format=yuv420p[a];[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[b];[a]setsar=1[c];[c][b]concat=n=2:v=1:a=0[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r 24 -c:a copy final_switch/$w.mp4 || { echo "$w FAILED join"; continue; }
 echo "$w done $(( $(date +%s)-T ))s $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 final_switch/$w.mp4)"; done
