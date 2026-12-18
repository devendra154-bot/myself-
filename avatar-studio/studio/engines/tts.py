"""Text to speech in the avatar's own voice.

IndicF5 (MIT, ai4bharat) clones a voice from a short reference clip plus its
transcript. It speaks Telugu, Tamil, Hindi and 8 more Indian languages, so
Telugu-English scripts work best with Telugu words in Telugu script and English
words as they are; it speaks English with an Indian accent.
"""
from __future__ import annotations

import re
import threading
from pathlib import Path

from .. import media

SAMPLE_RATE = 24000
_SENTENCE_END = re.compile(r"(?<=[.!?।॥。])\s+|\n+")


def split_script(text: str, max_chars: int = 220) -> list[str]:
    """Split a script into chunks the TTS model handles well (whole sentences)."""
    text = re.sub(r"[ \t]+", " ", text.strip())
    chunks: list[str] = []
    for sentence in filter(None, (s.strip() for s in _SENTENCE_END.split(text))):
        while len(sentence) > max_chars:
            cut = sentence.rfind(",", 0, max_chars)
            if cut < max_chars // 3:
                cut = sentence.rfind(" ", 0, max_chars)
            if cut <= 0:
                cut = max_chars
            chunks.append(sentence[: cut + 1].strip())
            sentence = sentence[cut + 1 :].strip()
        if chunks and len(chunks[-1]) + len(sentence) + 1 <= max_chars:
            chunks[-1] = f"{chunks[-1]} {sentence}"
        elif sentence:
            chunks.append(sentence)
    return chunks


class IndicF5Tts:
    """Loads the model once, on first use, and keeps it on the GPU."""

    def __init__(self, model_id: str, gpu_id: int = 0):
        self.model_id = model_id
        self.gpu_id = gpu_id
        self._model = None
        self._lock = threading.Lock()

    def _load(self):
        if self._model is None:
            import torch  # heavy imports only when real synthesis is needed
            from transformers import AutoModel

            model = AutoModel.from_pretrained(self.model_id, trust_remote_code=True)
            if torch.cuda.is_available():
                model = model.to(f"cuda:{self.gpu_id}")
            self._model = model
        return self._model

    def synthesize(self, text: str, ref_audio: Path, ref_text: str, out_wav: Path) -> Path:
        import numpy as np
        import soundfile as sf

        with self._lock:
            model = self._load()
            pause = np.zeros(int(SAMPLE_RATE * 0.25), dtype=np.float32)
            pieces = []
            for chunk in split_script(text):
                audio = model(chunk, ref_audio_path=str(ref_audio), ref_text=ref_text)
                audio = np.asarray(audio)
                if audio.dtype == np.int16:
                    audio = audio.astype(np.float32) / 32768.0
                pieces += [audio.astype(np.float32).reshape(-1), pause]
            if not pieces:
                raise ValueError("The script is empty.")
            sf.write(str(out_wav), np.concatenate(pieces[:-1]), samplerate=SAMPLE_RATE)
        return out_wav


class MockTts:
    """No AI: a quiet tone as long as the script would take to say (~14 chars/s)."""

    def __init__(self, ffmpeg: str):
        self.ffmpeg = ffmpeg

    def synthesize(self, text: str, ref_audio: Path, ref_text: str, out_wav: Path) -> Path:
        seconds = max(1.5, len(text.strip()) / 14)
        media.run([self.ffmpeg, "-y", "-v", "error", "-f", "lavfi",
                   "-i", f"sine=frequency=220:sample_rate={SAMPLE_RATE}:duration={seconds:.2f}",
                   "-af", "volume=0.15", "-ac", "1", str(out_wav)])
        return out_wav
