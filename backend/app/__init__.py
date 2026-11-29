from app.database import Base, engine
from app.models import user, video_history  # noqa: F401 — register models with Base

Base.metadata.create_all(bind=engine)
