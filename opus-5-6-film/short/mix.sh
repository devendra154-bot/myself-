#!/bin/bash
# Sound for the Short: film score re-cut (all splices on the beat), narration, effects -> short/audio/mix.wav
cd "$(dirname "$0")/audio"; d(){ python3 -c "print(int(round($1*1000)))"; }
V="hook:0.15 none:3.6 prompt:7.7 facts:11.1 code:14.9 demo:19.3 draft:25.9 sound:30.6 frames:34.7 result:38.95 cta:46.25"
S="impact:0:-7:0:4 whoosh:1:-12:0:1 whoosh:1.8:-12:0:1 whoosh:2.55:-12:0:1 whoosh:3.42:-7:0:1 impact:4.34:-15:0:1.2 impact:5.56:-15:0:1.2 impact:7.32:-12:0:2 whoosh:7.52:-8:0:1 whoosh:10.92:-8:0:1 whoosh:14.72:-8:0:1 whoosh:19.1:-6:0:1 drum:22.6:-13:0.85:1.1 drum:23.7:-13:0.85:1.1 drum:24.7:-13:0.85:1.1 impact:25.2:-12:0:2 whoosh:25.72:-8:0:1 whoosh:29.15:-8:0:1 whoosh:30.42:-8:0:1 whoosh:34.52:-8:0:1 riser:36.7:-9:0:3.8 impact:40.5:-5:0:4 whoosh:42.55:-8:0:1 drum:42.7:-9:0.85:1.15 impact:43.65:-11:0:3 whoosh:44.4:-8:0:1 impact:46.1:-3:0:3.4"
I=(-i ../../audio/music.mp3); F="[0:a]asplit=5[a][b][c][e][g];
[a]atrim=7.97:22.82,asetpts=PTS-STARTPTS,afade=t=out:st=14.8:d=0.05[m1];
[b]atrim=12.28:23.32,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=11:d=0.04,adelay=14780:all=1[m2];
[c]atrim=9.28:23.95,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,adelay=25780:all=1[m3];
[e]atrim=23.95:29.62,asetpts=PTS-STARTPTS,volume=-1dB,afade=t=out:st=5.6:d=0.06,adelay=40450:all=1[m4];
[g]atrim=39.85:43.35,asetpts=PTS-STARTPTS,afade=t=out:st=2.7:d=0.8,adelay=46000:all=1[m5];
[m1][m2][m3][m4][m5]amix=5:normalize=0:duration=longest,apad,atrim=0:49.5,volume=-6dB[mus];"
n=1; L=""; for v in $V; do I+=(-i vo_${v%%:*}.mp3); F+="[$n:a]aresample=44100,loudnorm=I=-17:TP=-2,aresample=44100,adelay=$(d ${v##*:}):all=1[v$n];"; L+="[v$n]"; n=$((n+1)); done
F+="${L}amix=11:normalize=0:duration=longest,highpass=f=80,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.6,aformat=channel_layouts=stereo,apad,atrim=0:49.5,asplit=2[vo][key];"
L=""; k=0; for s in $S; do IFS=: read f t g i l <<<"$s"; I+=(-i ../../audio/sfx_$f.mp3); F+="[$n:a]atrim=$i:$(python3 -c "print($i+$l)"),asetpts=PTS-STARTPTS,volume=${g}dB,adelay=$(d $t):all=1[s$n];"; L+="[s$n]"; n=$((n+1)); k=$((k+1)); done
F+="${L}amix=$k:normalize=0:duration=longest,apad,atrim=0:49.5[fx];[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];[md][vo][fx]amix=3:normalize=0,afade=t=out:st=49:d=0.5[o]"
ffmpeg -y -v error "${I[@]}" -filter_complex "$F" -map "[o]" -ar 48000 -c:a pcm_f32le raw.wav || exit 1
L=$(ffmpeg -i raw.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | grep -oE -- '-[0-9.]+'); ffmpeg -y -v error -i raw.wav -af "volume=$(python3 -c "print(-13.6-($L))")dB,alimiter=limit=0.76:level=false:attack=2:release=60" -ar 48000 mix.wav; rm raw.wav
ffmpeg -i mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
