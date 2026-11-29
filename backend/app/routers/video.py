import json
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.video_history import VideoHistory
from app.models.video_summary import VideoSummary
from app.schemas.video import (
    DownloadRequest,
    FormatsRequest,
    FormatsResponse,
    SummarizeRequest,
    SummarizeResponse,
    SummaryChapter,
    VideoHistoryItem,
    VideoHistoryResponse,
    VideoPreviewRequest,
    VideoPreviewResponse,
)
from app.utils.auth import get_current_user
from app.utils.downloader import download_media, get_available_formats
from app.utils.summarizer import summarize_transcript
from app.utils.transcript import extract_transcript
from app.utils.youtube import _extract_video_id, fetch_video_metadata

router = APIRouter(prefix="/api/video", tags=["video"])


@router.post("/preview", response_model=VideoPreviewResponse)
def preview_video(
    payload: VideoPreviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        metadata = fetch_video_metadata(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    # Persist to history
    history_entry = VideoHistory(
        user_id=current_user.id,
        video_id=metadata.video_id,
        title=metadata.title,
        channel_name=metadata.channel_name,
        thumbnail_url=metadata.thumbnail_url,
        youtube_url=payload.url,
    )
    db.add(history_entry)
    db.commit()

    return metadata


@router.get("/history", response_model=VideoHistoryResponse)
def get_history(
    page: int = 1,
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if page < 1:
        page = 1
    limit = min(limit, 50)
    offset = (page - 1) * limit

    total = db.query(VideoHistory).filter(VideoHistory.user_id == current_user.id).count()
    items = (
        db.query(VideoHistory)
        .filter(VideoHistory.user_id == current_user.id)
        .order_by(VideoHistory.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return VideoHistoryResponse(
        items=[VideoHistoryItem.model_validate(h) for h in items],
        total=total,
        page=page,
        limit=limit,
    )


# ── Part 2: AI Summarization & Media Downloads ───────────────────────────────

def _summary_to_response(row: VideoSummary, cached: bool = False) -> SummarizeResponse:
    key_points = json.loads(row.key_points_json or "[]")
    raw_chapters = json.loads(row.chapters_json or "[]")
    chapters = [SummaryChapter(**ch) for ch in raw_chapters]
    return SummarizeResponse(
        id=row.id,
        video_id=row.video_id,
        title=row.title,
        style=row.style,
        provider=row.provider,
        tldr=row.tldr,
        key_points=key_points,
        chapters=chapters,
        full_markdown=row.full_markdown,
        transcript_language=row.transcript_language,
        cached=cached,
        created_at=row.created_at,
    )


@router.post("/summarize", response_model=SummarizeResponse)
def summarize_video(
    payload: SummarizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    video_id = _extract_video_id(payload.url)
    if not video_id:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid YouTube URL")

    if not payload.force_refresh:
        cached_row = (
            db.query(VideoSummary)
            .filter(
                VideoSummary.user_id == current_user.id,
                VideoSummary.video_id == video_id,
                VideoSummary.style == payload.style,
            )
            .order_by(VideoSummary.created_at.desc())
            .first()
        )
        if cached_row:
            return _summary_to_response(cached_row, cached=True)

    try:
        transcript_data = extract_transcript(payload.url)
        summary_data = summarize_transcript(transcript_data, style=payload.style)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate summary: {exc}",
        )

    row = VideoSummary(
        user_id=current_user.id,
        video_id=transcript_data["video_id"],
        youtube_url=payload.url,
        title=transcript_data["title"],
        style=payload.style,
        provider=summary_data["provider"],
        tldr=summary_data["tldr"],
        key_points_json=json.dumps(summary_data["key_points"]),
        chapters_json=json.dumps(summary_data["chapters"]),
        full_markdown=summary_data["full_markdown"],
        transcript_language=transcript_data["language"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return _summary_to_response(row, cached=False)


@router.get("/summaries", response_model=list[SummarizeResponse])
def list_summaries(
    video_id: str | None = None,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(VideoSummary).filter(VideoSummary.user_id == current_user.id)
    if video_id:
        query = query.filter(VideoSummary.video_id == video_id)
    rows = query.order_by(VideoSummary.created_at.desc()).limit(min(limit, 50)).all()
    return [_summary_to_response(r, cached=True) for r in rows]


@router.post("/formats", response_model=FormatsResponse)
def list_formats(
    payload: FormatsRequest,
    _: User = Depends(get_current_user),
):
    try:
        return get_available_formats(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))


def _remove_file(path: Path) -> None:
    try:
        path.unlink(missing_ok=True)
    except OSError:
        pass


@router.post("/download")
def download_video(
    payload: DownloadRequest,
    background_tasks: BackgroundTasks,
    _: User = Depends(get_current_user),
):
    try:
        file_path, download_name, mime_type = download_media(payload.url, payload.format_choice)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Download error: {exc}",
        )

    background_tasks.add_task(_remove_file, file_path)
    return FileResponse(
        path=str(file_path),
        filename=download_name,
        media_type=mime_type,
    )
