"""End-to-end tests in demo mode (ffmpeg only), plus engine command checks."""
from __future__ import annotations

import subprocess
import time
from dataclasses import replace
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from studio import media
from studio.config import load_settings
from studio.engines import animate
from studio.engines.tts import split_script
from studio.app import create_app


def _ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


@pytest.fixture()
def samples(tmp_path: Path) -> dict[str, Path]:
    photo = tmp_path / "face.png"
    _ffmpeg("-f", "lavfi", "-i", "testsrc2=size=480x480:rate=1", "-frames:v", "1", str(photo))
    video = tmp_path / "talk.mp4"
    _ffmpeg("-f", "lavfi", "-i", "testsrc2=size=640x360:rate=30", "-f", "lavfi",
            "-i", "sine=frequency=300:duration=6", "-t", "6", "-shortest",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", str(video))
    silent = tmp_path / "silent.mp4"
    _ffmpeg("-f", "lavfi", "-i", "testsrc2=size=320x240:rate=25", "-t", "3",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", str(silent))
    voice = tmp_path / "voice.wav"
    _ffmpeg("-f", "lavfi", "-i", "sine=frequency=200:duration=8", str(voice))
    short = tmp_path / "short.wav"
    _ffmpeg("-f", "lavfi", "-i", "sine=frequency=200:duration=1", str(short))
    return {"photo": photo, "video": video, "silent": silent, "voice": voice, "short": short}


@pytest.fixture()
def client(tmp_path: Path, monkeypatch):
    monkeypatch.setenv("ENGINE", "mock")
    settings = replace(load_settings(), data_dir=tmp_path / "data", engine="mock")
    with TestClient(create_app(settings)) as c:
        yield c


def _upload(client, name, source: Path, voice: Path | None = None, transcript="வணக்கம், this is my voice"):
    files = {"source": (source.name, source.read_bytes())}
    if voice:
        files["voice"] = (voice.name, voice.read_bytes())
    return client.post("/api/avatars", data={"name": name, "voice_transcript": transcript}, files=files)


def _wait_done(client, video_id: str, timeout: float = 60) -> dict:
    end = time.time() + timeout
    while time.time() < end:
        v = client.get(f"/api/videos/{video_id}").json()
        if v["status"] in ("done", "failed"):
            return v
        time.sleep(0.3)
    raise AssertionError("video did not finish")


def test_photo_avatar_to_video(client, samples):
    res = _upload(client, "Me photo", samples["photo"], samples["voice"])
    assert res.status_code == 201, res.text
    avatar = res.json()
    assert avatar["kind"] == "photo" and avatar["voice_seconds"] == pytest.approx(8, abs=0.2)

    res = client.post("/api/videos", json={"avatar_id": avatar["id"],
                                           "script": "வணக்கம் friends! Today நாம ESP32 setup பண்ணலாம்."})
    assert res.status_code == 202, res.text
    video = _wait_done(client, res.json()["id"])
    assert video["status"] == "done", video["error"]
    mp4 = client.get(video["video_url"])
    assert mp4.status_code == 200 and mp4.headers["content-type"] == "video/mp4"
    assert client.get(video["thumb_url"]).status_code == 200


def test_video_avatar_uses_its_own_sound(client, samples, tmp_path):
    res = _upload(client, "Me video", samples["video"])
    assert res.status_code == 201, res.text
    avatar = res.json()
    assert avatar["kind"] == "video" and avatar["voice_seconds"] == pytest.approx(6, abs=0.3)

    res = client.post("/api/videos", json={"avatar_id": avatar["id"], "script": "Hello " * 40})
    video = _wait_done(client, res.json()["id"])
    assert video["status"] == "done", video["error"]
    out = tmp_path / "out.mp4"
    out.write_bytes(client.get(video["video_url"]).content)
    info = media.probe("ffprobe", out)
    kinds = sorted(s["codec_type"] for s in info["streams"])
    assert kinds == ["audio", "video"]
    # The 6 s avatar video is looped to cover the longer speech.
    assert float(info["format"]["duration"]) > 10


def test_rejections(client, samples):
    assert _upload(client, "x", samples["photo"]).status_code == 400            # photo needs a voice
    assert _upload(client, "x", samples["silent"]).status_code == 400           # silent video, no voice
    assert _upload(client, "x", samples["photo"], samples["short"]).status_code == 400  # 1 s voice
    bad = client.post("/api/avatars", data={"name": "x", "voice_transcript": "hi there"},
                      files={"source": ("notes.txt", b"hello")})
    assert bad.status_code == 400
    assert client.get("/api/avatars").json() == []

    avatar = _upload(client, "ok", samples["photo"], samples["voice"]).json()
    too_long = client.post("/api/videos", json={"avatar_id": avatar["id"], "script": "a" * 5000})
    assert too_long.status_code == 400
    assert client.post("/api/videos", json={"avatar_id": "av_nope", "script": "hi"}).status_code == 404
    assert client.get("/api/videos/../../etc").status_code == 404


def test_delete(client, samples):
    avatar = _upload(client, "tmp", samples["photo"], samples["voice"]).json()
    vid = client.post("/api/videos", json={"avatar_id": avatar["id"], "script": "Short test."}).json()
    _wait_done(client, vid["id"])
    assert client.delete(f"/api/videos/{vid['id']}").status_code == 204
    assert client.delete(f"/api/avatars/{avatar['id']}").status_code == 204
    assert client.get("/api/videos").json() == [] and client.get("/api/avatars").json() == []


def test_static_page(client):
    page = client.get("/")
    assert page.status_code == 200 and "Avatar Studio" in page.text


def test_split_script():
    text = "வணக்கம் friends! " + "This is a long sentence, with commas, " * 12 + "End."
    chunks = split_script(text, max_chars=120)
    assert all(len(c) <= 121 for c in chunks)
    assert " ".join(chunks).replace("  ", " ").startswith("வணக்கம் friends!")
    assert split_script("") == []


def test_musetalk_command(tmp_path, monkeypatch):
    repo = tmp_path / "MuseTalk"
    (repo / "scripts").mkdir(parents=True)
    (repo / "scripts/inference.py").write_text("")
    seen = {}

    def fake_run(cwd, cmd):
        seen["cwd"], seen["cmd"] = cwd, cmd
        out = Path(cmd[cmd.index("--result_dir") + 1]) / "v15"
        out.mkdir(parents=True)
        (out / "out.mp4").write_bytes(b"x")

    monkeypatch.setattr(animate, "_run_in", fake_run)
    engine = animate.MuseTalk(repo, "/envs/musetalk/bin/python", "ffmpeg", gpu_id=1)
    work = tmp_path / "work"
    work.mkdir()
    result = engine.render(tmp_path / "face.mp4", tmp_path / "speech.wav", tmp_path / "o.mp4", work)
    assert result.read_bytes() == b"x" and seen["cwd"] == repo
    cmd = seen["cmd"]
    assert cmd[:3] == ["/envs/musetalk/bin/python", "-m", "scripts.inference"]
    assert cmd[cmd.index("--version") + 1] == "v15" and "--use_float16" in cmd
    assert cmd[cmd.index("--gpu_id") + 1] == "1"
    config = (work / "musetalk_task.yaml").read_text()
    assert "face.mp4" in config and "speech.wav" in config and 'result_name: "out.mp4"' in config


def test_sadtalker_command(tmp_path, monkeypatch):
    repo = tmp_path / "SadTalker"
    repo.mkdir()
    (repo / "inference.py").write_text("")
    seen = {}

    def fake_run(cwd, cmd):
        seen["cmd"] = cmd
        (Path(cmd[cmd.index("--result_dir") + 1]) / "2026_01_01.mp4").write_bytes(b"y")

    monkeypatch.setattr(animate, "_run_in", fake_run)
    work = tmp_path / "work"
    work.mkdir()
    animate.SadTalker(repo, "py38").render(tmp_path / "f.png", tmp_path / "s.wav", tmp_path / "o.mp4", work)
    cmd = seen["cmd"]
    assert cmd[:2] == ["py38", "inference.py"] and "--still" in cmd
    assert cmd[cmd.index("--enhancer") + 1] == "gfpgan"
    assert (tmp_path / "o.mp4").read_bytes() == b"y"


def test_missing_engine_message(tmp_path):
    with pytest.raises(animate.AnimateError, match="MUSETALK_DIR"):
        animate.MuseTalk(None, "python", "ffmpeg").render(
            tmp_path / "a.mp4", tmp_path / "b.wav", tmp_path / "c.mp4", tmp_path)
