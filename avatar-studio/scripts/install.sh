#!/usr/bin/env bash
# Install Avatar Studio's AI engines on a PC with an NVIDIA GPU.
# Works on Ubuntu 22.04/24.04, and on Windows inside WSL2 (Ubuntu).
#
#   bash scripts/install.sh                 # studio + IndicF5 voice + MuseTalk lip sync
#   bash scripts/install.sh --with-sadtalker  # also SadTalker (head motion for photo avatars)
#
# Needs: NVIDIA driver (nvidia-smi works), git, ffmpeg, and conda/miniforge.
# Downloads about 15 GB (25 GB with SadTalker). Safe to run again: finished steps are skipped.
set -euo pipefail

WITH_SADTALKER=0
for arg in "$@"; do
  case "$arg" in
    --with-sadtalker) WITH_SADTALKER=1 ;;
    -h|--help) sed -n 2,10p "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

STUDIO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINES_DIR="${ENGINES_DIR:-$HOME/avatar-engines}"
# Pinned versions that Avatar Studio was written against.
MUSETALK_COMMIT=69963839c0cdb66f63a6530c98a329dc3015138b
SADTALKER_COMMIT=cd4c0465ae0b54a6f85af57f5c65fec9fe23e7f8

say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }

say "Checking your PC"
command -v nvidia-smi >/dev/null || die "No NVIDIA driver found (nvidia-smi). Install the driver first; on WSL2 install it on Windows."
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
command -v git >/dev/null || die "git is missing: sudo apt install -y git"
command -v ffmpeg >/dev/null || die "ffmpeg is missing: sudo apt install -y ffmpeg"
command -v conda >/dev/null || die "conda is missing. Install Miniforge: https://github.com/conda-forge/miniforge#install , then open a new terminal."
eval "$(conda shell.bash hook)"
mkdir -p "$ENGINES_DIR"

env_python() { conda run -n "$1" python -c 'import sys; print(sys.executable)'; }
make_env() {  # make_env NAME PYTHON_VERSION
  if conda env list | awk '{print $1}' | grep -qx "$1"; then
    echo "Environment $1 already exists."
  else
    conda create -y -n "$1" "python=$2"
  fi
}
clone_at() {  # clone_at URL DIR COMMIT
  if [ ! -d "$2/.git" ]; then git clone "$1" "$2"; fi
  git -C "$2" fetch -q origin "$3" 2>/dev/null || true
  git -C "$2" checkout -q "$3"
}

# --- 1. Studio + IndicF5 voice cloning -------------------------------------
say "1/3 Studio and IndicF5 voice (Python 3.10)"
make_env avatar-studio 3.10
conda activate avatar-studio
python -m pip install -q --upgrade pip
python -m pip install -q torch==2.4.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cu121
python -m pip install -q -r "$STUDIO_DIR/requirements.txt" -r "$STUDIO_DIR/requirements-tts.txt" "huggingface_hub[cli]"
STUDIO_PYTHON="$(env_python avatar-studio)"
conda deactivate

say "IndicF5 needs a free Hugging Face account"
echo "1) Open https://huggingface.co/ai4bharat/IndicF5 and accept its terms (instant)."
echo "2) Make a read token at https://huggingface.co/settings/tokens and paste it below."
conda run -n avatar-studio huggingface-cli whoami >/dev/null 2>&1 \
  || conda run --no-capture-output -n avatar-studio huggingface-cli login
conda run -n avatar-studio python -c "from huggingface_hub import snapshot_download as s; s('ai4bharat/IndicF5')" \
  || die "Could not download IndicF5. Did you accept its terms on Hugging Face?"

# --- 2. MuseTalk lip sync ----------------------------------------------------
say "2/3 MuseTalk 1.5 lip sync (Python 3.10, PyTorch 2.0.1)"
MUSETALK_DIR="$ENGINES_DIR/MuseTalk"
clone_at https://github.com/TMElyralab/MuseTalk.git "$MUSETALK_DIR" "$MUSETALK_COMMIT"
make_env musetalk 3.10
conda activate musetalk
python -m pip install -q --upgrade pip
python -m pip install -q torch==2.0.1 torchvision==0.15.2 torchaudio==2.0.2 --index-url https://download.pytorch.org/whl/cu118
python -m pip install -q -r "$MUSETALK_DIR/requirements.txt"
python -m pip install -q --no-cache-dir -U openmim "huggingface_hub[cli]" gdown "setuptools<81"
mim install -q mmengine
mim install -q "mmcv==2.0.1"
# chumpy (an mmpose dependency) cannot build in an isolated build environment.
python -m pip install -q --no-build-isolation chumpy
mim install -q "mmdet==3.1.0"
mim install -q "mmpose==1.1.0"

say "Downloading MuseTalk weights (official Hugging Face, ~5 GB)"
cd "$MUSETALK_DIR"
M=models
mkdir -p $M/musetalkV15 $M/syncnet $M/dwpose $M/face-parse-bisent $M/sd-vae $M/whisper
huggingface-cli download TMElyralab/MuseTalk --local-dir $M --include "musetalkV15/musetalk.json" "musetalkV15/unet.pth"
huggingface-cli download stabilityai/sd-vae-ft-mse --local-dir $M/sd-vae --include "config.json" "diffusion_pytorch_model.bin"
huggingface-cli download openai/whisper-tiny --local-dir $M/whisper --include "config.json" "pytorch_model.bin" "preprocessor_config.json"
huggingface-cli download yzd-v/DWPose --local-dir $M/dwpose --include "dw-ll_ucoco_384.pth"
huggingface-cli download ByteDance/LatentSync --local-dir $M/syncnet --include "latentsync_syncnet.pt"
[ -s $M/face-parse-bisent/79999_iter.pth ] || gdown 154JgKpzCPW82qINcVieuPH3fZ2e0P812 -O $M/face-parse-bisent/79999_iter.pth
[ -s $M/face-parse-bisent/resnet18-5c106cde.pth ] || curl -fL https://download.pytorch.org/models/resnet18-5c106cde.pth -o $M/face-parse-bisent/resnet18-5c106cde.pth
MUSETALK_PYTHON="$(env_python musetalk)"
conda deactivate
cd "$STUDIO_DIR"

# --- 3. SadTalker (optional) -------------------------------------------------
SADTALKER_DIR=""
SADTALKER_PYTHON=""
if [ "$WITH_SADTALKER" = 1 ]; then
  say "3/3 SadTalker head motion for photo avatars (Python 3.8)"
  SADTALKER_DIR="$ENGINES_DIR/SadTalker"
  clone_at https://github.com/OpenTalker/SadTalker.git "$SADTALKER_DIR" "$SADTALKER_COMMIT"
  make_env sadtalker 3.8
  conda activate sadtalker
  python -m pip install -q torch==1.12.1+cu113 torchvision==0.13.1+cu113 torchaudio==0.12.1 \
    --extra-index-url https://download.pytorch.org/whl/cu113
  python -m pip install -q -r "$SADTALKER_DIR/requirements.txt"
  (cd "$SADTALKER_DIR" && bash scripts/download_models.sh)
  SADTALKER_PYTHON="$(env_python sadtalker)"
  conda deactivate
else
  say "3/3 Skipping SadTalker (photo avatars use MuseTalk: lips move, head stays still)"
fi

# --- settings ----------------------------------------------------------------
say "Writing $STUDIO_DIR/.env"
ENV_FILE="$STUDIO_DIR/.env"
[ -f "$ENV_FILE" ] && cp "$ENV_FILE" "$ENV_FILE.bak"
cat > "$ENV_FILE" <<EOF
ENGINE=real
STUDIO_PYTHON=$STUDIO_PYTHON
MUSETALK_DIR=$MUSETALK_DIR
MUSETALK_PYTHON=$MUSETALK_PYTHON
SADTALKER_DIR=$SADTALKER_DIR
SADTALKER_PYTHON=$SADTALKER_PYTHON
GPU_ID=0
HOST=127.0.0.1
PORT=8700
EOF

say "Done. Start the studio with:  bash scripts/run.sh   then open http://127.0.0.1:8700"
