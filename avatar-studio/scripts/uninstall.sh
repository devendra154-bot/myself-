#!/usr/bin/env bash
# Remove everything scripts/install.sh added to this PC.
#
#   bash scripts/uninstall.sh              # engines, environments and downloaded models
#   bash scripts/uninstall.sh --all        # also your avatars and videos (data/) and .env
#
# It asks before deleting. The avatar-studio folder itself (the code) stays;
# delete it by hand if you want it gone too.
set -euo pipefail

STUDIO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINES_DIR="${ENGINES_DIR:-$HOME/avatar-engines}"
HF_CACHE="${HF_HOME:-$HOME/.cache/huggingface}/hub"
TORCH_CACHE="$HOME/.cache/torch/hub/checkpoints"
ALL=0
[ "${1:-}" = "--all" ] && ALL=1

echo "This removes:"
echo "  - conda environments: avatar-studio, musetalk, sadtalker"
echo "  - engines and their models: $ENGINES_DIR"
echo "  - the IndicF5 voice model from $HF_CACHE"
echo "  - the face-detector model s3fd-619a316812.pth from $TORCH_CACHE"
[ "$ALL" = 1 ] && echo "  - YOUR AVATARS AND VIDEOS: $STUDIO_DIR/data, and $STUDIO_DIR/.env"
read -r -p "Type yes to continue: " answer
[ "$answer" = "yes" ] || { echo "Nothing removed."; exit 0; }

if command -v conda >/dev/null; then
  for env in avatar-studio musetalk sadtalker; do
    if conda env list | awk '{print $1}' | grep -qx "$env"; then
      conda env remove -y -n "$env" >/dev/null && echo "Removed environment $env"
    fi
  done
fi
rm -rf "$ENGINES_DIR" && echo "Removed $ENGINES_DIR"
rm -rf "$HF_CACHE/models--ai4bharat--IndicF5" && echo "Removed IndicF5 model"
rm -f "$TORCH_CACHE/s3fd-619a316812.pth"
if [ "$ALL" = 1 ]; then
  rm -rf "$STUDIO_DIR/data" "$STUDIO_DIR/.env" "$STUDIO_DIR/.env.bak" && echo "Removed avatars, videos and settings"
fi
echo "Done. Free disk space is back; the code in $STUDIO_DIR is untouched."
