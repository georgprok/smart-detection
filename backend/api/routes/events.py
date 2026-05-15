"""Архив событий: список, видео, thumbnail, удаление."""
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import cast, String
from sqlalchemy.orm import Session

from api.db import get_db
from api.models import Event as EventModel
from api.schemas import EventOut

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=List[EventOut])
def list_events(
    camera_id: Optional[str] = None,
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    cls: Optional[str] = Query(None, alias="class"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    q = db.query(EventModel)

    if camera_id:
        q = q.filter(EventModel.camera_id == camera_id)
    if from_dt:
        q = q.filter(EventModel.started_at >= from_dt)
    if to_dt:
        q = q.filter(EventModel.started_at <= to_dt)
    if cls:
        # JSON массив в SQLite хранится как текст, ищем "person" (с кавычками)
        q = q.filter(cast(EventModel.classes, String).contains(f'"{cls}"'))

    return (
        q.order_by(EventModel.started_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{event_id}", response_model=EventOut)
def get_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(EventModel).filter(EventModel.id == event_id).first()
    if not event:
        raise HTTPException(404, "Событие не найдено")
    return event


@router.get("/{event_id}/video")
def get_event_video(event_id: int, db: Session = Depends(get_db)):
    """Воспроизведение в браузере"""
    event = db.query(EventModel).filter(EventModel.id == event_id).first()
    if not event or not event.video_path:
        raise HTTPException(404, "Видео не найдено")
    path = Path(event.video_path)
    if not path.exists():
        raise HTTPException(404, "Файл видео не найден на диске")
    # Без filename - для воспроизведения
    return FileResponse(str(path), media_type="video/mp4", headers={"Content-Disposition": "inline"})


@router.get("/{event_id}/download")
def download_event_video(event_id: int, db: Session = Depends(get_db)):
    """Скачивание файла"""
    event = db.query(EventModel).filter(EventModel.id == event_id).first()
    if not event or not event.video_path:
        raise HTTPException(404, "Видео не найдено")
    path = Path(event.video_path)
    if not path.exists():
        raise HTTPException(404, "Файл видео не найден на диске")
    # С filename - для скачивания
    return FileResponse(
        str(path),
        media_type="video/mp4",
        filename=path.name,
        headers={"Content-Disposition": f"attachment; filename={path.name}"}
    )

@router.get("/{event_id}/thumbnail")
def get_event_thumbnail(event_id: int, db: Session = Depends(get_db)):
    event = db.query(EventModel).filter(EventModel.id == event_id).first()
    if not event or not event.thumbnail_path:
        raise HTTPException(404, "Thumbnail не найден")
    path = Path(event.thumbnail_path)
    if not path.exists():
        raise HTTPException(404, "Файл thumbnail не найден на диске")
    return FileResponse(str(path), media_type="image/jpeg")


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(EventModel).filter(EventModel.id == event_id).first()
    if not event:
        raise HTTPException(404, "Событие не найдено")

    for path_str in [event.video_path, event.thumbnail_path]:
        if path_str:
            p = Path(path_str)
            if p.exists():
                p.unlink()

    db.delete(event)
    db.commit()
