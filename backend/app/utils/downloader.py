"""yt-dlp media format inspection and file download helpers."""
import re
import shutil
import time
import uuid
from pathlib import Path
from typing import Any

import yt_dlp

from app.config import DOWNLOAD_DIR
from app.schemas.video import FormatOption, FormatsResponse
from app.utils.youtube import _extract_video_id


def get_ffmpeg_path() -> str | None:
    sys_ffmpeg = shutil.which("ffmpeg")
    if sys_ffmpeg:
        return sys_ffmpeg
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def is_ffmpeg_available() -> bool:
    return get_ffmpeg_path() is not None


def _sanitize_filename(name: str) -> str:
    cleaned = re.sub(r'[\\/*?:"<>|]+', "", name or "video").strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned[:80] or "video"


def _cleanup_old_downloads(max_age_seconds: int = 1800) -> None:
    now = time.time()
    for p in DOWNLOAD_DIR.iterdir():
        if p.is_file():
            try:
                if now - p.stat().st_mtime > max_age_seconds:
                    p.unlink(missing_ok=True)
            except OSError:
                pass


def _estimate_size_mb(formats: list[dict[str, Any]], max_height: int, audio_only: bool = False) -> float | None:
    best_size = 0
    for f in formats:
        size = f.get("filesize") or f.get("filesize_approx") or 0
        if not size:
            continue
        if audio_only:
            if f.get("vcodec") == "none" and size > best_size:
                best_size = size
        else:
            h = f.get("height") or 0
            if h and h <= max_height and size > best_size:
                best_size = size
    return round(best_size / (1024 * 1024), 1) if best_size else None


def get_available_formats(url: str) -> FormatsResponse:
    ffmpeg_ok = is_ffmpeg_available()
    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(f"Could not inspect video formats: {exc}") from exc

    video_id = info.get("id") or _extract_video_id(url) or "unknown"
    title = info.get("title") or "YouTube Video"
    formats = info.get("formats") or []
    heights = {f.get("height") for f in formats if f.get("height")}

    presets = [
        ("1080p", "1080p Full HD (MP4)", 1080),
        ("720p", "720p HD (MP4)", 720),
        ("480p", "480p Standard (MP4)", 480),
        ("360p", "360p Fast (MP4)", 360),
    ]

    options: list[FormatOption] = []
    for choice, label, h in presets:
        has_height = any(fh and fh >= h * 0.85 for fh in heights) if heights else True
        note = None
        if not ffmpeg_ok and h >= 1080:
            note = "Best progressive MP4 fallback (install ffmpeg for adaptive 1080p)"
        options.append(
            FormatOption(
                choice=choice,
                label=label,
                ext="mp4",
                filesize_mb=_estimate_size_mb(formats, h, audio_only=False),
                available=has_height,
                note=note,
            )
        )

    options.append(
        FormatOption(
            choice="mp3",
            label="Audio Only (MP3)" if ffmpeg_ok else "Audio Only (M4A)",
            ext="mp3" if ffmpeg_ok else "m4a",
            filesize_mb=_estimate_size_mb(formats, 0, audio_only=True),
            available=True,
            note=None if ffmpeg_ok else "M4A audio (install ffmpeg for MP3 conversion)",
        )
    )

    return FormatsResponse(
        video_id=video_id,
        title=title,
        ffmpeg_available=ffmpeg_ok,
        options=options,
    )


def download_media(url: str, format_choice: str = "720p") -> tuple[Path, str, str]:
    """
    Downloads the requested video/audio into DOWNLOAD_DIR.
    Returns (file_path, friendly_download_name, mime_type).
    """
    _cleanup_old_downloads()
    ffmpeg_path = get_ffmpeg_path()
    ffmpeg_ok = ffmpeg_path is not None
    job_id = uuid.uuid4().hex[:8]
    out_tmpl = str(DOWNLOAD_DIR / f"{job_id}_%(id)s.%(ext)s")

    height_map = {"1080p": 1080, "720p": 720, "480p": 480, "360p": 360}
    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "outtmpl": out_tmpl,
    }
    if ffmpeg_path:
        ydl_opts["ffmpeg_location"] = ffmpeg_path

    if format_choice == "mp3":
        if ffmpeg_ok:
            ydl_opts["format"] = "bestaudio/best"
            ydl_opts["postprocessors"] = [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "192",
                }
            ]
        else:
            ydl_opts["format"] = "bestaudio[ext=m4a]/bestaudio/best"
    else:
        max_h = height_map.get(format_choice, 720)
        if ffmpeg_ok:
            ydl_opts["format"] = (
                f"bestvideo[height<={max_h}][ext=mp4]+bestaudio[ext=m4a]/"
                f"best[height<={max_h}][ext=mp4]/best[height<={max_h}]/best"
            )
            ydl_opts["merge_output_format"] = "mp4"
        else:
            ydl_opts["format"] = (
                f"best[height<={max_h}][ext=mp4][acodec!=none][vcodec!=none]/"
                f"best[ext=mp4][acodec!=none][vcodec!=none]/best[height<={max_h}]/best"
            )

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(f"Download failed: {exc}") from exc

    # Locate the downloaded file matching job_id
    matches = list(DOWNLOAD_DIR.glob(f"{job_id}_*"))
    if not matches:
        raise ValueError("Downloaded file could not be located on disk")

    file_path = matches[0]
    ext = file_path.suffix.lstrip(".") or "mp4"
    safe_title = _sanitize_filename(info.get("title") or info.get("id") or "video")
    download_name = f"{safe_title}.{ext}"

    mime_map = {
        "mp4": "video/mp4",
        "webm": "video/webm",
        "mp3": "audio/mpeg",
        "m4a": "audio/mp4",
    }
    mime_type = mime_map.get(ext.lower(), "application/octet-stream")
    return file_path, download_name, mime_type
