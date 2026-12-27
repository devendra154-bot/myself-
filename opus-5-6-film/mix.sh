#!/bin/bash
# bash mix.sh [ta|te|te_bunty|short]
# Builds audio/mix.wav: score re-cut to the picture, narration, effects. Voice ducks the score.
cd "$(dirname "$0")/audio"
d(){ python3 -c "print(int(round($1*1000)))"; }
V="spark:1.2 title:6.0 code:10.0 bridge:16.0 atom:20.2 n1:27.15 n2:31.05 n3:34.05 price:38.0 same:39.5 end:41.6"
X=mp3; P=vo_; O=mix.wav
if [ "$1" = ta ]; then X=wav; P=ta/vo_; O=mix_ta.wav; V="${V/price:38.0 /}"; V="${V/end:41.6/end:41.35} price:37.9 ask:42.75"; fi
if [ "$1" = te ]; then X=wav; P=te/vo_; O=mix_te.wav; V="spark:1.2 title:6.0 code:10.0 bridge:15.8 atom:20.25 n1:27.15 n2:31.05 n3:34.05 price:37.9 same:39.5 end:41.35 ask:42.9"; fi
if [ "$1" = te_bunty ]; then X=wav; P=te_bunty/vo_; O=mix_te_bunty.wav; V="spark:1.2 title:6.0 code:10.25 bridge:15.9 atom:20.35 n1:27.1 n2:31.03 n3:34.5 price:37.95 same:39.55 end:41.4 ask:42.95"; fi
# the film inside the Short: same mix without the closing question, which the Short asks itself
if [ "$1" = short ]; then X=wav; P=te_bunty/vo_; O=mix_short_film.wav; V="spark:1.2 title:6.0 code:10.25 bridge:15.9 atom:20.35 n1:27.1 n2:31.03 n3:34.5 price:37.95 same:39.55 end:41.4"; fi
N=$(wc -w <<<"$V")
# file:start:gain(dB):trim-in:trim-len
S="sfx_riser:1.25:-9:0:3.75 sfx_impact:5:-5:0:4 sfx_whoosh:8.62:-4:0:1.4 sfx_whoosh:14.7:-13:0:1.4 sfx_riser:18.95:-14:0:3.9 sfx_whoosh:22.45:-3:0:1.4 sfx_impact:22.85:-13:0:4 sfx_riser:23.2:-13:0:3.8 sfx_impact:27:-6:0:4 sfx_drum:29.3:-9:0.85:1.15 sfx_impact:30.2:-10:0:3 sfx_whoosh:30.92:-7:0:1 sfx_drum:32.5:-9:0.85:1.15 sfx_impact:33.4:-10:0:3 sfx_whoosh:33.92:-7:0:1 sfx_drum:35.85:-9:0.85:1.15 sfx_impact:36.8:-8:0:3 sfx_ember:0.3:14:0:4 sfx_ember:37.6:14:0:3.4 sfx_impact:41:-3:0:4"
I=(-i music.mp3); F="[0:a]asplit=4[a][b][c][e];
[a]atrim=3:18.02,asetpts=PTS-STARTPTS,afade=t=out:st=15:d=0.02[m1];
[b]atrim=11.98:24,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,volume=1.5dB,adelay=14980:all=1[m2];
[c]atrim=24:34.55,asetpts=PTS-STARTPTS,afade=t=out:st=10.47:d=0.08,volume=-1.5dB,adelay=27000:all=1[m3];
[e]atrim=39.85:44.95,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=3.4:d=0.6,adelay=40900:all=1[m4];
[m1][m2][m3][m4]amix=4:normalize=0:duration=longest,apad,atrim=0:45,volume=-5dB[mus];"
n=1; L=""; for v in $V; do I+=(-i $P${v%%:*}.$X); F+="[$n:a]aresample=44100,adelay=$(d ${v##*:}):all=1[v$n];"; L+="[v$n]"; n=$((n+1)); done
F+="${L}amix=$N:normalize=0:duration=longest,highpass=f=70,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=4dB,aformat=channel_layouts=stereo,apad,atrim=0:45,asplit=2[vo][key];"
L=""; k=0; for s in $S; do IFS=: read f t g i l <<<"$s"; I+=(-i $f.mp3); F+="[$n:a]atrim=$i:$(python3 -c "print($i+$l)"),asetpts=PTS-STARTPTS,volume=${g}dB,adelay=$(d $t):all=1[s$n];"; L+="[s$n]"; n=$((n+1)); k=$((k+1)); done
F+="${L}amix=$k:normalize=0:duration=longest,apad,atrim=0:45[fx];[mus][key]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=350[md];[md][vo][fx]amix=3:normalize=0,afade=t=out:st=44.5:d=0.5[o]"
ffmpeg -y -v error "${I[@]}" -filter_complex "$F" -map "[o]" -ar 48000 -c:a pcm_f32le raw.wav || exit 1
J=$(ffmpeg -i raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | grep "\"$1\"" | grep -oE -- '-?[0-9.]+' | tail -1; }
ffmpeg -y -v error -i raw.wav -af "volume=$(python3 -c "print(-14-($(g input_i)))")dB,alimiter=limit=0.76:level=false:attack=2:release=60" -ar 48000 $O; rm raw.wav
ffmpeg -i $O -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -3
