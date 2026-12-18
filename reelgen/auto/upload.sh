#!/bin/bash
# Usage: auto/upload.sh <local file> <name in bucket>  -> prints the public URL
set -e
P=atwzdzfslgpnntigtjrr
K=$(curl -s "https://api.supabase.com/v1/projects/$P/api-keys?reveal=true" | python3 -c "import json,sys;print(next(k['api_key'] for k in json.load(sys.stdin) if k['name']=='service_role'))")
T=$(case "$1" in *.jpg) echo image/jpeg;; *) echo video/mp4;; esac)
curl -sf -X POST "https://$P.supabase.co/storage/v1/object/reels/$2" -H "Authorization: Bearer $K" -H "Content-Type: $T" -H "x-upsert: true" --data-binary @"$1" >/dev/null
echo "https://$P.supabase.co/storage/v1/object/public/reels/$2"
