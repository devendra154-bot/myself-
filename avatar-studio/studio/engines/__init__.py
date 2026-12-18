from __future__ import annotations

from ..config import Settings
from .animate import MockAnimator, MuseTalk, SadTalker
from .tts import IndicF5Tts, MockTts


class Engines:
    """The TTS model and the animators chosen by the settings."""

    def __init__(self, settings: Settings):
        self.settings = settings
        if settings.engine == "mock":
            self.tts = MockTts(settings.ffmpeg)
            mock = MockAnimator(settings.ffmpeg, settings.ffprobe)
            self.video_animator = self.photo_animator = mock
            return
        self.tts = IndicF5Tts(settings.tts_model, settings.gpu_id)
        musetalk = MuseTalk(settings.musetalk_dir, settings.musetalk_python,
                            settings.ffmpeg, settings.gpu_id, settings.musetalk_fp16)
        self.video_animator = musetalk
        if settings.photo_engine == "sadtalker":
            self.photo_animator = SadTalker(settings.sadtalker_dir, settings.sadtalker_python)
        else:
            self.photo_animator = musetalk

    def describe(self) -> dict:
        s = self.settings
        return {
            "mode": s.engine,
            "tts": "placeholder tone" if s.engine == "mock" else f"IndicF5 ({s.tts_model})",
            "video_avatars": "placeholder" if s.engine == "mock" else "MuseTalk 1.5",
            "photo_avatars": "placeholder" if s.engine == "mock" else
            ("SadTalker" if s.photo_engine == "sadtalker" else "MuseTalk 1.5"),
            "musetalk_ready": bool(s.musetalk_dir and (s.musetalk_dir / "scripts/inference.py").is_file()),
            "sadtalker_ready": bool(s.sadtalker_dir and (s.sadtalker_dir / "inference.py").is_file()),
        }
