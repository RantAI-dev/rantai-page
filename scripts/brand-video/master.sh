#!/bin/bash
# Master one video's audio and mux it:  FFMPEG=... ./master.sh <name> <final-basename>
#   out/<name>.raw.wav  -> loudnorm (two pass, -14 LUFS, -1.5 dBTP) -> AAC 160 kbps
#   out/<name>.silent.mp4 + audio -> <final>.mp4 ; silent copy -> <final>-muted.mp4
#   plus a waveform + spectrogram PNG for review in out/<name>.audio.png
set -euo pipefail
cd "$(dirname "$0")"
n=$1; final=$2
FF=${FFMPEG:?set FFMPEG}
raw=out/$n.raw.wav
stats=$($FF -hide_banner -nostats -i "$raw" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$stats" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
# Gain to -14 LUFS, then a gentle limiter at -1.5 dBFS (keeps true peak under -1 dBTP).
gain=$(awk -v i="$(get input_i)" 'BEGIN{printf "%.2f", -14.2 - i}')
$FF -y -hide_banner -loglevel error -i "$raw" -af "volume=${gain}dB,alimiter=limit=0.8:attack=4:release=60:level=false:asc=1,aresample=48000" -ac 2 -c:a pcm_s16le out/$n.master.wav
$FF -y -hide_banner -loglevel error -i out/$n.silent.mp4 -i out/$n.master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart "$final.mp4"
cp out/$n.silent.mp4 "$final-muted.mp4"
$FF -y -hide_banner -loglevel error -i out/$n.master.wav -filter_complex "[0:a]showwavespic=s=1600x240:split_channels=0:colors=#44a6fa[w];[0:a]showspectrumpic=s=1600x360:legend=1:scale=log:fscale=log:color=intensity[s];[w]pad=1888:240:144:0:black[wp];[s]scale=1888:ih[s2];[wp][s2]vstack" -frames:v 1 out/$n.audio.png
echo "== $n"
$FF -hide_banner -nostats -i "$final.mp4" -map 0:a -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|LRA:|Peak:" | tr -s ' '
ls -la "$final.mp4" "$final-muted.mp4" | awk '{print $5, $9}'
