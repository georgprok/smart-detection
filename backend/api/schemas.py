"""Pydantic схемы для API."""
from __future__ import annotations
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


# ─── Камеры ────────────────────────────────────────────────


class CameraIn(BaseModel):
    id: str
    name: str
    source: str                         # "0" для вебки или RTSP URL
    enabled: bool = True
    target_classes: List[str] = ["person"]
    ignore_classes: List[str] = []
    min_confidence: float = 0.35
    min_motion_area: int = 900
    record_seconds_after: int = 10
    prebuffer_seconds: int = 3
    rois: List[List[float]] = []        # [[x, y, w, h], ...]


class CameraUpdate(BaseModel):
    """Все поля опциональны — обновляем только то, что передали."""
    name: Optional[str] = None
    source: Optional[str] = None
    enabled: Optional[bool] = None
    target_classes: Optional[List[str]] = None
    ignore_classes: Optional[List[str]] = None
    min_confidence: Optional[float] = None
    min_motion_area: Optional[int] = None
    record_seconds_after: Optional[int] = None
    prebuffer_seconds: Optional[int] = None
    rois: Optional[List[List[float]]] = None


class CameraOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    source: str
    enabled: bool
    target_classes: List[str]
    ignore_classes: List[str]
    min_confidence: float
    min_motion_area: int
    record_seconds_after: int
    prebuffer_seconds: int
    rois: List[List[float]]
    created_at: datetime
    updated_at: datetime
    is_running: bool = False            # статус пайплайна, не хранится в БД


# ─── События ───────────────────────────────────────────────


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    camera_id: str
    started_at: datetime
    ended_at: Optional[datetime]
    duration_seconds: Optional[float]
    classes: List[str]
    video_path: Optional[str]
    thumbnail_path: Optional[str]
    created_at: datetime


# ─── Утилиты ───────────────────────────────────────────────


class ConnectionTestIn(BaseModel):
    source: str


class ConnectionTestResult(BaseModel):
    success: bool
    error: Optional[str] = None
    snapshot_b64: Optional[str] = None  # base64 JPEG превью
