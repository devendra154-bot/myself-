"""Avatars and videos stored as folders with a JSON record each."""
from __future__ import annotations

import json
import secrets
import threading
import time
from pathlib import Path


def new_id(prefix: str) -> str:
    return f"{prefix}_{time.strftime('%Y%m%d')}_{secrets.token_hex(4)}"


def valid_id(value: str, prefix: str) -> bool:
    head, _, rest = value.partition("_")
    return head == prefix and rest.replace("_", "").isalnum() and len(value) < 64


class Store:
    def __init__(self, data_dir: Path):
        self.avatars_dir = data_dir / "avatars"
        self.videos_dir = data_dir / "videos"
        self.avatars_dir.mkdir(parents=True, exist_ok=True)
        self.videos_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    # -- generic -------------------------------------------------------------
    def _read(self, folder: Path) -> dict | None:
        path = folder / "record.json"
        if not path.is_file():
            return None
        return json.loads(path.read_text(encoding="utf-8"))

    def _write(self, folder: Path, record: dict) -> dict:
        folder.mkdir(parents=True, exist_ok=True)
        tmp = folder / "record.json.tmp"
        with self._lock:
            tmp.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
            tmp.replace(folder / "record.json")
        return record

    def _list(self, base: Path) -> list[dict]:
        records = [r for r in (self._read(p) for p in base.iterdir() if p.is_dir()) if r]
        return sorted(records, key=lambda r: r.get("created_at", 0), reverse=True)

    # -- avatars -------------------------------------------------------------
    def avatar_dir(self, avatar_id: str) -> Path:
        return self.avatars_dir / avatar_id

    def save_avatar(self, record: dict) -> dict:
        return self._write(self.avatar_dir(record["id"]), record)

    def get_avatar(self, avatar_id: str) -> dict | None:
        return self._read(self.avatar_dir(avatar_id)) if valid_id(avatar_id, "av") else None

    def list_avatars(self) -> list[dict]:
        return self._list(self.avatars_dir)

    # -- videos --------------------------------------------------------------
    def video_dir(self, video_id: str) -> Path:
        return self.videos_dir / video_id

    def save_video(self, record: dict) -> dict:
        record["updated_at"] = time.time()
        return self._write(self.video_dir(record["id"]), record)

    def get_video(self, video_id: str) -> dict | None:
        return self._read(self.video_dir(video_id)) if valid_id(video_id, "vid") else None

    def list_videos(self) -> list[dict]:
        return self._list(self.videos_dir)
