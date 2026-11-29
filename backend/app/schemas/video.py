from datetime import datetime
from pydantic import BaseModel, HttpUrl, field_validator
import re


# ── Request ───────────────────────────────────────────────────────────────────

YOUTUBE_PATTERN = re.compile(
    r"(https?://)?(www\.)?"
    r"(youtube\.com/(watch\?v=|shorts/|embed/)|youtu\.be/)"
    r"[\w\-]{11}"
)


class VideoPreviewRequest(BaseModel):
    url: str

    @field_validator("url")
    @classmethod
    def validate_youtube_url(cls, v: str) -> str:
        v = v.strip()
        if not YOUTUBE_PATTERN.search(v):
            raise ValueError(
                "Please provide a valid YouTube URL "
                "(youtube.com/watch?v=..., youtu.be/..., or Shorts)"
            )
        return v


# ── Response ──────────────────────────────────────────────────────────────────

class VideoPreviewResponse(BaseModel):
    video_id: str
    title: str
    channel_name: str | None
    duration_seconds: int | None
    duration_formatted: str | None
    view_count: int | None
    thumbnail_url: str | None
    embed_url: str
    description_snippet: str | None


class VideoHistoryItem(BaseModel):
    id: int
    video_id: str
    title: str
    channel_name: str | None
    thumbnail_url: str | None
    youtube_url: str
    created_at: datetime

    model_config = {"from_attributes": True}


class VideoHistoryResponse(BaseModel):
    items: list[VideoHistoryItem]
    total: int
    page: int
    limit: int


# ── Part 2: Summarization ─────────────────────────────────────────────────────

class SummarizeRequest(BaseModel):
    url: str
    style: str = "concise"  # concise | detailed | bullets | study_notes
    force_refresh: bool = False

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        v = v.strip()
        if not YOUTUBE_PATTERN.search(v):
            raise ValueError("Please provide a valid YouTube URL")
        return v

    @field_validator("style")
    @classmethod
    def validate_style(cls, v: str) -> str:
        allowed = {"concise", "detailed", "bullets", "study_notes"}
        v = v.strip().lower()
        return v if v in allowed else "concise"


class SummaryChapter(BaseModel):
    timestamp: str
    topic: str
    summary: str


class SummarizeResponse(BaseModel):
    id: int
    video_id: str
    title: str
    style: str
    provider: str
    tldr: str
    key_points: list[str]
    chapters: list[SummaryChapter]
    full_markdown: str
    transcript_language: str
    cached: bool = False
    created_at: datetime


# ── Part 2: Downloads ─────────────────────────────────────────────────────────

class FormatsRequest(BaseModel):
    url: str

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        v = v.strip()
        if not YOUTUBE_PATTERN.search(v):
            raise ValueError("Please provide a valid YouTube URL")
        return v


class FormatOption(BaseModel):
    choice: str          # "1080p", "720p", "480p", "360p", "mp3"
    label: str           # "1080p Full HD (MP4)"
    ext: str             # "mp4" | "mp3" | "m4a"
    filesize_mb: float | None = None
    available: bool = True
    note: str | None = None


class FormatsResponse(BaseModel):
    video_id: str
    title: str
    ffmpeg_available: bool
    options: list[FormatOption]


class DownloadRequest(BaseModel):
    url: str
    format_choice: str = "720p"  # 1080p | 720p | 480p | 360p | mp3

    @field_validator("url")
    @classmethod
    def validate_url(cls, v: str) -> str:
        v = v.strip()
        if not YOUTUBE_PATTERN.search(v):
            raise ValueError("Please provide a valid YouTube URL")
        return v

    @field_validator("format_choice")
    @classmethod
    def validate_choice(cls, v: str) -> str:
        allowed = {"1080p", "720p", "480p", "360p", "mp3"}
        v = v.strip().lower()
        if v not in allowed:
            raise ValueError("Unsupported format choice. Choose 1080p, 720p, 480p, 360p, or mp3.")
        return v
