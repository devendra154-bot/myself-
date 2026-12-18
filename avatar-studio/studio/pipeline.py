"""Make one video: script -> speech in the avatar's voice -> lip-synced video."""
from __future__ import annotations

import queue
import shutil
import threading
import time
import traceback
from pathlib import Path

from . import media
from .config import Settings
from .engines import Engines
from .store import Store


class Pipeline:
    """Runs one video at a time (a single GPU), in a background thread."""

    def __init__(self, settings: Settings, store: Store, engines: Engines):
        self.settings, self.store, self.engines = settings, store, engines
        self._queue: queue.Queue[str] = queue.Queue()
        self._thread = threading.Thread(target=self._worker, name="video-worker", daemon=True)

    def start(self) -> None:
        # Videos left unfinished by a restart are queued again, oldest first.
        for record in reversed(self.store.list_videos()):
            if record["status"] in ("queued", "running"):
                record.update(status="queued", step="Waiting", progress=0)
                self.store.save_video(record)
                self._queue.put(record["id"])
        self._thread.start()

    def submit(self, video_id: str) -> None:
        self._queue.put(video_id)

    def queue_position(self, video_id: str) -> int | None:
        waiting = list(self._queue.queue)
        return waiting.index(video_id) + 1 if video_id in waiting else None

    def _worker(self) -> None:
        while True:
            video_id = self._queue.get()
            try:
                self.render(video_id)
            except Exception:  # keep the worker alive; the error is on the record
                traceback.print_exc()
            finally:
                self._queue.task_done()

    def _step(self, record: dict, step: str, progress: int) -> None:
        record.update(status="running", step=step, progress=progress)
        self.store.save_video(record)

    def render(self, video_id: str) -> dict:
        record = self.store.get_video(video_id)
        if not record or record["status"] not in ("queued", "running"):
            return record or {}
        avatar = self.store.get_avatar(record["avatar_id"])
        folder = self.store.video_dir(video_id)
        work = folder / "work"
        started = time.time()
        s = self.settings
        try:
            if not avatar:
                raise ValueError("This video's avatar was deleted.")
            avatar_dir = self.store.avatar_dir(avatar["id"])
            work.mkdir(parents=True, exist_ok=True)

            self._step(record, "Speaking the script in your voice", 10)
            speech = folder / "speech.wav"
            self.engines.tts.synthesize(record["script"], avatar_dir / avatar["voice_file"],
                                        avatar["voice_transcript"], speech)

            self._step(record, "Animating the avatar (lip sync)", 40)
            animator = (self.engines.photo_animator if avatar["kind"] == "photo"
                        else self.engines.video_animator)
            raw = work / "animated.mp4"
            animator.render(avatar_dir / avatar["source_file"], speech, raw, work)

            self._step(record, "Finishing the video", 90)
            final = folder / "video.mp4"
            media.finalize(s.ffmpeg, raw, speech, final)
            media.thumbnail(s.ffmpeg, final, folder / "thumb.jpg")

            record.update(status="done", step="Done", progress=100, error=None,
                          duration=round(media.duration(s.ffprobe, final), 2),
                          render_seconds=round(time.time() - started, 1),
                          video_file="video.mp4", thumb_file="thumb.jpg")
        except Exception as exc:
            record.update(status="failed", step="Failed", error=str(exc)[:2000],
                          render_seconds=round(time.time() - started, 1))
        finally:
            shutil.rmtree(work, ignore_errors=True)
            self.store.save_video(record)
        return record
