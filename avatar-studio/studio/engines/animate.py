"""Turn an avatar (photo or video) plus a speech WAV into a lip-synced video.

MuseTalk (MIT, Tencent Music) re-draws the mouth on every frame of a video or
photo to match the audio. SadTalker (MIT) animates a single photo with head
motion and expressions. Each runs in its own Python environment, so they are
called as separate processes.
"""
from __future__ import annotations

import os
import shutil
import tempfile
from pathlib import Path

from .. import media


class AnimateError(RuntimeError):
    pass


def _check_dir(path: Path | None, name: str, marker: str) -> Path:
    if not path or not (path / marker).is_file():
        raise AnimateError(
            f"{name} is not installed. Set {name.upper()}_DIR in .env to its folder "
            f"(run scripts/install.sh), then restart the studio."
        )
    return path


class MuseTalk:
    def __init__(self, repo: Path | None, python: str, ffmpeg: str, gpu_id: int = 0,
                 fp16: bool = True):
        self.repo, self.python, self.ffmpeg, self.gpu_id = repo, python, ffmpeg, gpu_id
        self.fp16 = fp16

    def render(self, source: Path, speech_wav: Path, out_mp4: Path, work: Path) -> Path:
        repo = _check_dir(self.repo, "MuseTalk", "scripts/inference.py")
        result_dir = work / "musetalk"
        result_dir.mkdir(parents=True, exist_ok=True)
        config = work / "musetalk_task.yaml"
        # Paths are absolute because MuseTalk runs with its own folder as cwd.
        config.write_text(
            "task_0:\n"
            f'  video_path: "{source.resolve().as_posix()}"\n'
            f'  audio_path: "{speech_wav.resolve().as_posix()}"\n'
            '  result_name: "out.mp4"\n',
            encoding="utf-8",
        )
        ffmpeg_dir = Path(shutil.which(self.ffmpeg) or self.ffmpeg).resolve().parent
        cmd = [
            self.python, "-m", "scripts.inference",
            "--inference_config", str(config),
            "--result_dir", str(result_dir),
            "--unet_model_path", "models/musetalkV15/unet.pth",
            "--unet_config", "models/musetalkV15/musetalk.json",
            "--version", "v15",
            "--gpu_id", str(self.gpu_id),
            "--ffmpeg_path", str(ffmpeg_dir),
        ]
        if self.fp16:
            cmd.append("--use_float16")
        _run_in(repo, cmd)
        produced = result_dir / "v15" / "out.mp4"
        if not produced.is_file():
            raise AnimateError("MuseTalk finished without writing a video.")
        shutil.move(str(produced), out_mp4)
        return out_mp4


class SadTalker:
    def __init__(self, repo: Path | None, python: str):
        self.repo, self.python = repo, python

    def render(self, source: Path, speech_wav: Path, out_mp4: Path, work: Path) -> Path:
        repo = _check_dir(self.repo, "SadTalker", "inference.py")
        result_dir = work / "sadtalker"
        result_dir.mkdir(parents=True, exist_ok=True)
        cmd = [
            self.python, "inference.py",
            "--driven_audio", str(speech_wav.resolve()),
            "--source_image", str(source.resolve()),
            "--result_dir", str(result_dir.resolve()),
            "--still", "--preprocess", "full", "--enhancer", "gfpgan",
        ]
        _run_in(repo, cmd)
        videos = sorted(result_dir.glob("*.mp4"), key=lambda p: p.stat().st_mtime)
        if not videos:
            raise AnimateError("SadTalker finished without writing a video.")
        shutil.move(str(videos[-1]), out_mp4)
        return out_mp4


class MockAnimator:
    """No AI: shows the photo, or loops the video, for as long as the speech lasts."""

    def __init__(self, ffmpeg: str, ffprobe: str):
        self.ffmpeg, self.ffprobe = ffmpeg, ffprobe

    def render(self, source: Path, speech_wav: Path, out_mp4: Path, work: Path) -> Path:
        seconds = media.duration(self.ffprobe, speech_wav)
        if source.suffix.lower() in media.IMAGE_EXTS:
            inputs = ["-loop", "1", "-framerate", "25", "-i", str(source)]
        else:
            inputs = ["-stream_loop", "-1", "-i", str(source)]
        media.run([self.ffmpeg, "-y", "-v", "error", *inputs, "-t", f"{seconds:.2f}",
                   "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p", "-r", "25",
                   "-an", "-c:v", "libx264", "-preset", "veryfast", str(out_mp4)])
        return out_mp4


def _run_in(cwd: Path, cmd: list[str]) -> None:
    env = dict(os.environ, PYTHONUNBUFFERED="1")
    log = Path(tempfile.gettempdir()) / "avatar-studio-last-engine.log"
    import subprocess

    proc = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, env=env, timeout=4 * 3600)
    log.write_text(f"$ {' '.join(cmd)}\n\n{proc.stdout}\n{proc.stderr}", encoding="utf-8")
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout).strip()[-1500:]
        raise AnimateError(f"{cmd[1] if len(cmd) > 1 else cmd[0]} failed: {tail}\n(full log: {log})")
