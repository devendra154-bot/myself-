#!/usr/bin/env bash
# Usage: ./render.sh <source.mp4>   (run inside this folder; needs ffmpeg + Noto Serif Telugu/Display fonts)
set -e
V="$1"
python3 build_ass.py
FC="[0:v]crop=1280:590:0:65,setsar=1,split=2[a][b];[a]scale=-2:1920,crop=1080:1920,scale=270:480,boxblur=12:2,scale=1080:1920:flags=bicubic,eq=brightness=-0.16:saturation=0.85[bg];[b]scale=-2:1350:flags=lanczos,crop=1080:1350,unsharp=5:5:0.6,format=yuva420p[fg0];[1:v]format=gray,scale=1080:1350[m];[fg0][m]alphamerge[fg];[bg][fg]overlay=0:150:format=auto,eq=contrast=1.08:saturation=1.12:gamma=0.97,colorbalance=bs=0.06:gs=0.02:rh=0.05:gh=0.02,vignette=PI/4.5,noise=alls=7:allf=t,subtitles=lyrics.ass,fade=t=in:st=0:d=1,fade=t=out:st=58:d=2,format=yuv420p[v]"
ffmpeg -y -ss 52 -t 60 -i "$V" -loop 1 -i mask.png -filter_complex "$FC" -map "[v]" -map 0:a \
  -af "afade=t=in:st=0:d=1,afade=t=out:st=57:d=3" -c:v libx264 -preset slow -crf 19 -maxrate 14M -bufsize 28M \
  -r 24 -c:a aac -b:a 192k -movflags +faststart -shortest Udayinchina_9x16_lyrical_60s.mp4
