"""SQLAlchemy ORM модели."""
from datetime import datetime
from sqlalchemy import Column, String, Boolean, Float, Integer, JSON, DateTime
from api.db import Base


class Camera(Base):
    __tablename__ = "cameras"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    source = Column(String, nullable=False)     # "0" для вебки или RTSP URL
    enabled = Column(Boolean, default=True)

    target_classes = Column(JSON, default=list)
    ignore_classes = Column(JSON, default=list)

    min_confidence = Column(Float, default=0.35)
    min_motion_area = Column(Integer, default=900)
    record_seconds_after = Column(Integer, default=10)
    prebuffer_seconds = Column(Integer, default=3)

    # Список зон: [[x, y, w, h], ...] в относительных координатах 0..1
    rois = Column(JSON, default=list)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    camera_id = Column(String, nullable=False, index=True)

    started_at = Column(DateTime, nullable=False, index=True)
    ended_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Float, nullable=True)

    classes = Column(JSON, default=list)        # ["person", "cat"]
    video_path = Column(String, nullable=True)
    thumbnail_path = Column(String, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
