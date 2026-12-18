"""Settings, read from environment variables (or a .env file next to the app)."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.split(" #", 1)[0].split("\t#", 1)[0]  # drop inline comments
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


@dataclass(frozen=True)
class Settings:
    data_dir: Path
    # "real" uses IndicF5 + MuseTalk/SadTalker; "mock" makes placeholder audio and
    # video with ffmpeg only, for trying the app on a machine without a GPU.
    engine: str
    ffmpeg: str
    ffprobe: str
    # MuseTalk checkout and the Python of its own environment.
    musetalk_dir: Path | None
    musetalk_python: str
    # SadTalker checkout and the Python of its own environment (optional).
    sadtalker_dir: Path | None
    sadtalker_python: str
    # Photo avatars: "sadtalker" (head moves) or "musetalk" (only lips move).
    photo_engine: str
    tts_model: str
    gpu_id: int
    # Half precision: faster on NVIDIA GPUs; turn off (0) on CPU.
    musetalk_fp16: bool
    max_script_chars: int
    host: str
    port: int


def _opt_path(name: str) -> Path | None:
    value = os.environ.get(name, "").strip()
    return Path(value).expanduser().resolve() if value else None


def load_settings() -> Settings:
    _load_dotenv(ROOT / ".env")
    musetalk_dir = _opt_path("MUSETALK_DIR")
    sadtalker_dir = _opt_path("SADTALKER_DIR")
    photo_engine = os.environ.get("PHOTO_ENGINE", "").strip().lower()
    if photo_engine not in ("sadtalker", "musetalk"):
        photo_engine = "sadtalker" if sadtalker_dir else "musetalk"
    return Settings(
        data_dir=(_opt_path("DATA_DIR") or ROOT / "data"),
        engine=os.environ.get("ENGINE", "real").strip().lower(),
        ffmpeg=os.environ.get("FFMPEG", "ffmpeg"),
        ffprobe=os.environ.get("FFPROBE", "ffprobe"),
        musetalk_dir=musetalk_dir,
        musetalk_python=os.environ.get("MUSETALK_PYTHON", "python"),
        sadtalker_dir=sadtalker_dir,
        sadtalker_python=os.environ.get("SADTALKER_PYTHON", "python"),
        photo_engine=photo_engine,
        tts_model=os.environ.get("TTS_MODEL", "ai4bharat/IndicF5"),
        gpu_id=int(os.environ.get("GPU_ID", "0")),
        musetalk_fp16=os.environ.get("MUSETALK_FP16", "1").strip() not in ("0", "false", "no"),
        max_script_chars=int(os.environ.get("MAX_SCRIPT_CHARS", "3000")),
        host=os.environ.get("HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", "8700")),
    )
