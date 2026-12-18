"""Avatar Studio web server: the studio page plus a small JSON API."""
from __future__ import annotations

import shutil
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import media
from .config import ROOT, Settings, load_settings
from .engines import Engines
from .pipeline import Pipeline
from .store import Store, new_id

MAX_UPLOAD_BYTES = 500 * 1024 * 1024
MAX_VOICE_SECONDS = 15.0
MIN_VOICE_SECONDS = 3.0


class NewVideo(BaseModel):
    avatar_id: str
    script: str = Field(min_length=1)
    title: str = ""


def _save_upload(upload: UploadFile, dst: Path) -> Path:
    size = 0
    with dst.open("wb") as out:
        while chunk := upload.file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_UPLOAD_BYTES:
                out.close()
                dst.unlink(missing_ok=True)
                raise HTTPException(413, "That file is larger than 500 MB.")
            out.write(chunk)
    return dst


def _ext(upload: UploadFile | None) -> str:
    return Path(upload.filename or "").suffix.lower() if upload else ""


def _public_avatar(a: dict) -> dict:
    return {k: a[k] for k in ("id", "name", "kind", "created_at", "voice_transcript",
                              "voice_seconds", "language_hint") if k in a}


def _public_video(v: dict, pipeline: Pipeline) -> dict:
    out = {k: v.get(k) for k in ("id", "title", "avatar_id", "avatar_name", "script", "status",
                                 "step", "progress", "error", "duration", "render_seconds",
                                 "created_at")}
    out["queue_position"] = pipeline.queue_position(v["id"]) if v["status"] == "queued" else None
    out["video_url"] = f"/api/videos/{v['id']}/file" if v["status"] == "done" else None
    out["thumb_url"] = f"/api/videos/{v['id']}/thumb" if v["status"] == "done" else None
    return out


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    store = Store(settings.data_dir)
    engines = Engines(settings)
    pipeline = Pipeline(settings, store, engines)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        pipeline.start()
        yield

    app = FastAPI(title="Avatar Studio", lifespan=lifespan)
    app.state.pipeline, app.state.store = pipeline, store

    @app.get("/api/status")
    def status():
        return {"engine": engines.describe(), "max_script_chars": settings.max_script_chars}

    # -- avatars -------------------------------------------------------------
    @app.get("/api/avatars")
    def list_avatars():
        return [_public_avatar(a) for a in store.list_avatars()]

    @app.post("/api/avatars", status_code=201)
    def create_avatar(
        name: str = Form(..., min_length=1, max_length=60),
        source: UploadFile = File(..., description="A face photo, or a 10-60 s video of you talking"),
        voice_transcript: str = Form(..., min_length=2, max_length=600),
        voice: UploadFile | None = File(None, description="5-15 s of your voice (optional for videos)"),
        voice_start: float = Form(0.0, ge=0),
        language_hint: str = Form("telugu-english", max_length=30),
    ):
        ext = _ext(source)
        if ext in media.IMAGE_EXTS:
            kind = "photo"
        elif ext in media.VIDEO_EXTS:
            kind = "video"
        else:
            raise HTTPException(400, "The avatar must be a photo (JPG/PNG/WebP) or a video (MP4/MOV/WebM).")
        if voice is not None and not voice.filename:
            voice = None
        if voice is not None and _ext(voice) not in media.AUDIO_EXTS | media.VIDEO_EXTS:
            raise HTTPException(400, "The voice sample must be an audio file (WAV/MP3/M4A/WebM).")
        if kind == "photo" and voice is None:
            raise HTTPException(400, "A photo avatar needs a voice sample: 5-15 seconds of you speaking.")

        avatar_id = new_id("av")
        folder = store.avatar_dir(avatar_id)
        upload_dir = folder / "upload"
        upload_dir.mkdir(parents=True, exist_ok=True)
        try:
            raw_source = _save_upload(source, upload_dir / f"source{ext}")
            if kind == "photo":
                source_file = "source.png"
                media.normalize_image(settings.ffmpeg, raw_source, folder / source_file)
                media.normalize_image(settings.ffmpeg, raw_source, folder / "thumb.jpg", max_side=320)
            else:
                source_file = "source.mp4"
                media.normalize_video(settings.ffmpeg, raw_source, folder / source_file)
                media.thumbnail(settings.ffmpeg, folder / source_file, folder / "thumb.jpg")

            if voice is not None:
                voice_src = _save_upload(voice, upload_dir / f"voice{_ext(voice)}")
            elif media.has_stream(settings.ffprobe, raw_source, "audio"):
                voice_src = raw_source  # use the voice recorded in the avatar video
            else:
                raise HTTPException(400, "This video has no sound. Add a separate voice sample.")
            voice_file = "voice.wav"
            media.to_wav(settings.ffmpeg, voice_src, folder / voice_file,
                         start=voice_start, max_seconds=MAX_VOICE_SECONDS)
            voice_seconds = media.duration(settings.ffprobe, folder / voice_file)
            if voice_seconds < MIN_VOICE_SECONDS:
                raise HTTPException(400, f"The voice sample is only {voice_seconds:.1f} s; use 5-15 seconds.")
        except HTTPException:
            shutil.rmtree(folder, ignore_errors=True)
            raise
        except media.MediaError as exc:
            shutil.rmtree(folder, ignore_errors=True)
            raise HTTPException(400, f"Could not read that file: {exc}") from exc
        finally:
            shutil.rmtree(upload_dir, ignore_errors=True)

        record = store.save_avatar({
            "id": avatar_id, "name": name.strip(), "kind": kind, "created_at": time.time(),
            "source_file": source_file, "voice_file": voice_file,
            "voice_transcript": voice_transcript.strip(), "voice_seconds": round(voice_seconds, 1),
            "language_hint": language_hint.strip(),
        })
        return _public_avatar(record)

    def _avatar_or_404(avatar_id: str) -> dict:
        avatar = store.get_avatar(avatar_id)
        if not avatar:
            raise HTTPException(404, "No such avatar.")
        return avatar

    @app.get("/api/avatars/{avatar_id}/thumb")
    def avatar_thumb(avatar_id: str):
        _avatar_or_404(avatar_id)
        return FileResponse(store.avatar_dir(avatar_id) / "thumb.jpg")

    @app.get("/api/avatars/{avatar_id}/voice")
    def avatar_voice(avatar_id: str):
        avatar = _avatar_or_404(avatar_id)
        return FileResponse(store.avatar_dir(avatar_id) / avatar["voice_file"], media_type="audio/wav")

    @app.delete("/api/avatars/{avatar_id}", status_code=204)
    def delete_avatar(avatar_id: str):
        _avatar_or_404(avatar_id)
        shutil.rmtree(store.avatar_dir(avatar_id), ignore_errors=True)

    # -- videos --------------------------------------------------------------
    @app.get("/api/videos")
    def list_videos():
        return [_public_video(v, pipeline) for v in store.list_videos()]

    @app.post("/api/videos", status_code=202)
    def create_video(body: NewVideo):
        avatar = _avatar_or_404(body.avatar_id)
        script = body.script.strip()
        if not script:
            raise HTTPException(400, "Write a script first.")
        if len(script) > settings.max_script_chars:
            raise HTTPException(400, f"The script is {len(script)} characters; the limit is "
                                     f"{settings.max_script_chars}. Split it into shorter videos.")
        record = store.save_video({
            "id": new_id("vid"), "title": body.title.strip()[:80] or script[:50],
            "avatar_id": avatar["id"], "avatar_name": avatar["name"], "script": script,
            "status": "queued", "step": "Waiting", "progress": 0, "error": None,
            "created_at": time.time(),
        })
        pipeline.submit(record["id"])
        return _public_video(record, pipeline)

    def _video_or_404(video_id: str) -> dict:
        video = store.get_video(video_id)
        if not video:
            raise HTTPException(404, "No such video.")
        return video

    @app.get("/api/videos/{video_id}")
    def get_video(video_id: str):
        return _public_video(_video_or_404(video_id), pipeline)

    @app.get("/api/videos/{video_id}/file")
    def video_file(video_id: str):
        video = _video_or_404(video_id)
        if video["status"] != "done":
            raise HTTPException(409, "This video is not ready yet.")
        name = "".join(c if c.isalnum() or c in "-_ " else "_" for c in video["title"])[:50] or "video"
        return FileResponse(store.video_dir(video_id) / "video.mp4", media_type="video/mp4",
                            filename=f"{name.strip()}.mp4", content_disposition_type="inline")

    @app.get("/api/videos/{video_id}/thumb")
    def video_thumb(video_id: str):
        _video_or_404(video_id)
        path = store.video_dir(video_id) / "thumb.jpg"
        if not path.is_file():
            raise HTTPException(404, "No thumbnail yet.")
        return FileResponse(path)

    @app.delete("/api/videos/{video_id}", status_code=204)
    def delete_video(video_id: str):
        video = _video_or_404(video_id)
        if video["status"] == "running":
            raise HTTPException(409, "This video is being made right now; delete it when it finishes.")
        if video["status"] == "queued":
            video.update(status="cancelled", step="Cancelled")
            store.save_video(video)
        shutil.rmtree(store.video_dir(video_id), ignore_errors=True)

    app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="web")
    return app


def main() -> None:
    import uvicorn

    settings = load_settings()
    print(f"Avatar Studio: http://{settings.host}:{settings.port}  (engine: {settings.engine})")
    uvicorn.run(create_app(settings), host=settings.host, port=settings.port)


if __name__ == "__main__":
    main()
