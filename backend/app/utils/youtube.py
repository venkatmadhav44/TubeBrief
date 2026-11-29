import re
from typing import Any

import yt_dlp

from app.schemas.video import VideoPreviewResponse

YOUTUBE_ID_PATTERN = re.compile(
    r"(?:youtube\.com/(?:watch\?v=|shorts/|embed/)|youtu\.be/)([\w\-]{11})"
)


def _extract_video_id(url: str) -> str | None:
    match = YOUTUBE_ID_PATTERN.search(url)
    return match.group(1) if match else None


def _format_duration(seconds: int | None) -> str | None:
    if seconds is None:
        return None
    h, rem = divmod(int(seconds), 3600)
    m, s = divmod(rem, 60)
    if h:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def fetch_video_metadata(url: str) -> VideoPreviewResponse:
    """
    Uses yt-dlp in metadata-only mode (no download).
    Raises ValueError on invalid / unavailable video.
    """
    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
        # Use a browser-like user agent to reduce bot detection
        "http_headers": {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        },
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info: dict = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(f"Could not fetch video: {exc}") from exc

    video_id = info.get("id") or _extract_video_id(url)
    if not video_id:
        raise ValueError("Could not determine video ID")

    # Pick best thumbnail
    thumbnail_url: str | None = info.get("thumbnail")
    thumbnails: list[dict] = info.get("thumbnails") or []
    if thumbnails:
        # Prefer maxresdefault if available
        hq = next(
            (t for t in reversed(thumbnails) if "maxres" in (t.get("id") or "")),
            thumbnails[-1],
        )
        thumbnail_url = hq.get("url", thumbnail_url)

    description: str | None = info.get("description")
    description_snippet: str | None = None
    if description:
        description_snippet = description[:300].strip()
        if len(description) > 300:
            description_snippet += "…"

    return VideoPreviewResponse(
        video_id=video_id,
        title=info.get("title", "Unknown Title"),
        channel_name=info.get("uploader") or info.get("channel"),
        duration_seconds=info.get("duration"),
        duration_formatted=_format_duration(info.get("duration")),
        view_count=info.get("view_count"),
        thumbnail_url=thumbnail_url,
        embed_url=f"https://www.youtube.com/embed/{video_id}",
        description_snippet=description_snippet,
    )
