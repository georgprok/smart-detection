"""CRUD камер + тест подключения."""
import base64
from datetime import datetime
from typing import List

import cv2
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.db import get_db
from api.models import Camera as CameraModel
from api.schemas import CameraIn, CameraOut, CameraUpdate, ConnectionTestIn, ConnectionTestResult
from api.manager import CameraManager

router = APIRouter(prefix="/api/cameras", tags=["cameras"])

# Поля, изменение которых требует перезапуска пайплайна
_RELOAD_FIELDS = {
    "source", "target_classes", "ignore_classes",
    "min_confidence", "min_motion_area", "prebuffer_seconds", "rois",
}


def _camera_out(cam: CameraModel) -> CameraOut:
    out = CameraOut.model_validate(cam)
    out.is_running = CameraManager().is_running(cam.id)
    return out


@router.get("", response_model=List[CameraOut])
def list_cameras(db: Session = Depends(get_db)):
    cameras = db.query(CameraModel).order_by(CameraModel.created_at).all()
    return [_camera_out(c) for c in cameras]


@router.post("/test", response_model=ConnectionTestResult)
def test_connection(data: ConnectionTestIn):
    """Проверяет, открывается ли источник, возвращает снапшот."""
    source_str = str(data.source)
    src = int(source_str) if source_str.isdigit() else source_str

    cap = cv2.VideoCapture(src)
    if not cap.isOpened():
        cap.release()
        return ConnectionTestResult(
            success=False,
            error=f"Не удалось открыть источник: {data.source}",
        )

    ok, frame = cap.read()
    cap.release()

    if not ok or frame is None:
        return ConnectionTestResult(
            success=False,
            error="Источник открылся, но кадр получить не удалось",
        )

    _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    snapshot_b64 = base64.b64encode(buf.tobytes()).decode()
    return ConnectionTestResult(success=True, snapshot_b64=snapshot_b64)


@router.post("", response_model=CameraOut, status_code=201)
def create_camera(data: CameraIn, db: Session = Depends(get_db)):
    if db.query(CameraModel).filter(CameraModel.id == data.id).first():
        raise HTTPException(400, f"Камера с id '{data.id}' уже существует")

    cam = CameraModel(**data.model_dump())
    db.add(cam)
    db.commit()
    db.refresh(cam)

    if cam.enabled:
        CameraManager().start_camera(cam)

    return _camera_out(cam)


@router.get("/{camera_id}", response_model=CameraOut)
def get_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = db.query(CameraModel).filter(CameraModel.id == camera_id).first()
    if not cam:
        raise HTTPException(404, "Камера не найдена")
    return _camera_out(cam)


@router.put("/{camera_id}", response_model=CameraOut)
def update_camera(camera_id: str, data: CameraUpdate, db: Session = Depends(get_db)):
    cam = db.query(CameraModel).filter(CameraModel.id == camera_id).first()
    if not cam:
        raise HTTPException(404, "Камера не найдена")

    changed = data.model_dump(exclude_none=True)
    for field, value in changed.items():
        setattr(cam, field, value)
    cam.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(cam)

    manager = CameraManager()
    if changed.keys() & _RELOAD_FIELDS:
        manager.reload_camera(camera_id)
    elif "enabled" in changed:
        if cam.enabled:
            manager.start_camera(cam)
        else:
            manager.stop_camera(camera_id)

    return _camera_out(cam)


@router.delete("/{camera_id}", status_code=204)
def delete_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = db.query(CameraModel).filter(CameraModel.id == camera_id).first()
    if not cam:
        raise HTTPException(404, "Камера не найдена")
    CameraManager().stop_camera(camera_id)
    db.delete(cam)
    db.commit()


@router.post("/{camera_id}/start", response_model=CameraOut)
def start_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = db.query(CameraModel).filter(CameraModel.id == camera_id).first()
    if not cam:
        raise HTTPException(404, "Камера не найдена")
    CameraManager().start_camera(cam)
    return _camera_out(cam)


@router.post("/{camera_id}/stop", response_model=CameraOut)
def stop_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = db.query(CameraModel).filter(CameraModel.id == camera_id).first()
    if not cam:
        raise HTTPException(404, "Камера не найдена")
    CameraManager().stop_camera(camera_id)
    return _camera_out(cam)
