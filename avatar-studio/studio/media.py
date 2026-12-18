"""Small ffmpeg helpers. Every call passes arguments as a list (no shell)."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv", ".avi"}
AUDIO_EXTS = {".wav", ".mp3", ".m4a", ".ogg", ".webm", ".flac", ".aac"}


class MediaError(RuntimeError):
    pass


def run(cmd: list[str], timeout: int = 3600) -> str:
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout).strip()[-1500:]
        raise MediaError(f"{Path(cmd[0]).name} failed ({proc.returncode}): {tail}")
    return proc.stdout


def probe(ffprobe: str, path: Path) -> dict:
    out = run([ffprobe, "-v", "error", "-print_format", "json",
               "-show_format", "-show_streams", str(path)], timeout=60)
    return json.loads(out)


def duration(ffprobe: str, path: Path) -> float:
    info = probe(ffprobe, path)
    try:
        return float(info["format"]["duration"])
    except (KeyError, ValueError) as exc:
        raise MediaError(f"Could not read the length of {path.name}") from exc


def has_stream(ffprobe: str, path: Path, kind: str) -> bool:
    return any(s.get("codec_type") == kind for s in probe(ffprobe, path).get("streams", []))


def to_wav(ffmpeg: str, src: Path, dst: Path, start: float = 0.0,
           max_seconds: float | None = None, rate: int = 24000) -> Path:
    """Convert any audio (or a video's soundtrack) to mono WAV, optionally trimmed."""
    cmd = [ffmpeg, "-y", "-v", "error", "-ss", f"{start:.2f}", "-i", str(src), "-vn"]
    if max_seconds:
        cmd += ["-t", f"{max_seconds:.2f}"]
    cmd += ["-ac", "1", "-ar", str(rate), "-sample_fmt", "s16", str(dst)]
    run(cmd)
    return dst


def normalize_video(ffmpeg: str, src: Path, dst: Path, fps: int = 25, max_height: int = 1080) -> Path:
    """Re-encode an uploaded avatar video to constant 25 fps H.264 without audio."""
    run([ffmpeg, "-y", "-v", "error", "-i", str(src), "-an",
         "-vf", f"fps={fps},scale=-2:'min({max_height},ih)':flags=lanczos,format=yuv420p",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", str(dst)])
    return dst


def normalize_image(ffmpeg: str, src: Path, dst: Path, max_side: int = 1024) -> Path:
    run([ffmpeg, "-y", "-v", "error", "-i", str(src),
         "-vf", f"scale='min({max_side},iw)':'min({max_side},ih)':force_original_aspect_ratio=decrease",
         "-frames:v", "1", str(dst)])
    return dst


def thumbnail(ffmpeg: str, src: Path, dst: Path, at: float = 0.5) -> Path:
    run([ffmpeg, "-y", "-v", "error", "-ss", f"{at:.2f}", "-i", str(src),
         "-frames:v", "1", "-vf", "scale=320:-2", str(dst)])
    return dst


def finalize(ffmpeg: str, video: Path, audio: Path, dst: Path) -> Path:
    """Put the speech track on the rendered video and make a web-playable MP4."""
    run([ffmpeg, "-y", "-v", "error", "-i", str(video), "-i", str(audio),
         "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "veryfast",
         "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
         "-shortest", "-movflags", "+faststart", str(dst)])
    return dst
