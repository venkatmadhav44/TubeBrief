"""Transcript extraction with youtube-transcript-api and yt-dlp fallback."""
import json
import re
from typing import Any

import httpx
import yt_dlp

from app.config import MAX_TRANSCRIPT_CHARS
from app.utils.youtube import _extract_video_id, _format_duration


def _clean_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    return text


def _fetch_via_transcript_api(video_id: str) -> tuple[list[dict[str, Any]], str] | None:
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
    except ImportError:
        return None

    try:
        # Support both youtube-transcript-api >= 1.0 (instance .fetch/.list) and 0.6.x (classmethods)
        if hasattr(YouTubeTranscriptApi, "list_transcripts"):
            transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
            try:
                t = transcript_list.find_manually_created_transcript(["en", "en-US", "en-GB"])
            except Exception:
                try:
                    t = transcript_list.find_generated_transcript(["en", "en-US", "en-GB"])
                except Exception:
                    t = next(iter(transcript_list))
            lang = getattr(t, "language_code", "en")
            raw = t.fetch()
        else:
            api = YouTubeTranscriptApi()
            fetched = api.fetch(video_id, languages=["en", "en-US", "en-GB"])
            lang = getattr(fetched, "language_code", "en")
            raw = list(fetched)

        segments = []
        for item in raw:
            if isinstance(item, dict):
                text = _clean_text(item.get("text", ""))
                start = float(item.get("start", 0.0))
            else:
                text = _clean_text(getattr(item, "text", ""))
                start = float(getattr(item, "start", 0.0))
            if text:
                segments.append({"start": start, "text": text})
        if segments:
            return segments, lang
    except Exception:
        return None
    return None


def _fetch_via_ytdlp(url: str) -> tuple[list[dict[str, Any]], str, str, str] | None:
    """Fallback: extract automatic/manual subtitles or description metadata via yt-dlp."""
    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
        "writesubtitles": True,
        "writeautomaticsub": True,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except Exception:
        return None

    title = info.get("title") or "YouTube Video"
    description = info.get("description") or ""

    # Look for json3 subtitles in manual or automatic captions
    sub_sources = [info.get("subtitles") or {}, info.get("automatic_captions") or {}]
    for source in sub_sources:
        for lang_key in ["en", "en-US", "en-GB", *list(source.keys())]:
            tracks = source.get(lang_key) or []
            json3_track = next((t for t in tracks if t.get("ext") == "json3" and t.get("url")), None)
            if json3_track:
                try:
                    resp = httpx.get(json3_track["url"], timeout=10.0)
                    if resp.status_code == 200:
                        data = resp.json()
                        segments = []
                        for ev in data.get("events", []):
                            segs = ev.get("segs") or []
                            txt = _clean_text("".join(s.get("utf8", "") for s in segs))
                            if txt and txt != "\n":
                                start_sec = float(ev.get("tStartMs", 0)) / 1000.0
                                segments.append({"start": start_sec, "text": txt})
                        if segments:
                            return segments, lang_key, title, description
                except Exception:
                    continue

    # No captions found; return metadata fallback
    return [], "en", title, description


def extract_transcript(url: str) -> dict[str, Any]:
    """
    Returns:
      {
        "video_id": str,
        "title": str,
        "language": str,
        "segments": [{"start": float, "text": str}, ...],
        "formatted_text": str,
        "has_captions": bool,
      }
    """
    video_id = _extract_video_id(url)
    if not video_id:
        raise ValueError("Could not determine video ID from URL")

    # Fetch basic title via yt-dlp quickly if needed, or try transcript API first
    api_result = _fetch_via_transcript_api(video_id)
    ytdlp_result = _fetch_via_ytdlp(url)

    title = "YouTube Video"
    description = ""
    segments: list[dict[str, Any]] = []
    lang = "en"

    if ytdlp_result is not None:
        yt_segs, yt_lang, yt_title, yt_desc = ytdlp_result
        title = yt_title
        description = yt_desc
        if api_result is not None:
            segments, lang = api_result
        elif yt_segs:
            segments, lang = yt_segs, yt_lang
    elif api_result is not None:
        segments, lang = api_result

    has_captions = len(segments) > 0

    if not has_captions:
        # Graceful fallback using description when video has no captions
        desc_lines = [line.strip() for line in description.splitlines() if line.strip()]
        if not desc_lines:
            desc_lines = [f"Video title: {title}"]
        segments = [{"start": 0.0, "text": line} for line in desc_lines[:25]]

    # Format with [MM:SS] timestamps, truncated to MAX_TRANSCRIPT_CHARS
    lines: list[str] = []
    total_chars = 0
    for seg in segments:
        ts = _format_duration(int(seg["start"])) or "0:00"
        line = f"[{ts}] {seg['text']}"
        if total_chars + len(line) + 1 > MAX_TRANSCRIPT_CHARS:
            break
        lines.append(line)
        total_chars += len(line) + 1

    return {
        "video_id": video_id,
        "title": title,
        "language": lang,
        "segments": segments,
        "formatted_text": "\n".join(lines),
        "has_captions": has_captions,
    }
