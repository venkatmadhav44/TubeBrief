from datetime import datetime, timezone

from sqlalchemy import Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class VideoSummary(Base):
    __tablename__ = "video_summaries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    video_id: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    youtube_url: Mapped[str] = mapped_column(Text, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    style: Mapped[str] = mapped_column(String(32), nullable=False, default="concise")
    provider: Mapped[str] = mapped_column(String(64), nullable=False, default="extractive")
    tldr: Mapped[str] = mapped_column(Text, nullable=False)
    key_points_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    chapters_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    full_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    transcript_language: Mapped[str] = mapped_column(String(16), nullable=False, default="en")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )

    user = relationship("User", backref="video_summaries")
