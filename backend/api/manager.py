"""Управление пайплайнами камер — запуск, остановка, перезапуск."""
import threading
from datetime import datetime
from pathlib import Path
from typing import Callable, Dict, Optional

import api.db as db
from api.models import Camera as CameraModel, Event as EventModel
from core.config import CameraConfig, AppConfig
from core.pipeline import CameraPipeline


class CameraManager:
    """Singleton-менеджер всех активных камер."""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    instance = super().__new__(cls)
                    instance._initialized = False
                    cls._instance = instance
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._initialized = True
        self.pipelines: Dict[str, CameraPipeline] = {}
        self.threads: Dict[str, threading.Thread] = {}
        self.app_cfg: Optional[AppConfig] = None
        self._broadcast_fn: Optional[Callable] = None

    def configure(self, app_cfg: AppConfig, broadcast_fn: Optional[Callable] = None):
        self.app_cfg = app_cfg
        self._broadcast_fn = broadcast_fn

    # ── Управление пайплайнами ─────────────────────────────

    def start_all_enabled(self):
        session = db.SessionLocal()
        try:
            cameras = session.query(CameraModel).filter(CameraModel.enabled == True).all()
            for cam in cameras:
                self.start_camera(cam)
        finally:
            session.close()

    def start_camera(self, cam: CameraModel):
        if cam.id in self.pipelines:
            return

        cfg = self._to_camera_config(cam)
        pipeline = CameraPipeline(
            cfg=cfg,
            model_path=self.app_cfg.model,
            output_dir=self.app_cfg.output_dir,
            frame_width=self.app_cfg.frame_width,
            on_event_start=self._on_event_start,
            on_event_stop=self._on_event_stop,
        )
        thread = threading.Thread(
            target=pipeline.run,
            name=f"cam-{cam.id}",
            daemon=True,
        )
        self.pipelines[cam.id] = pipeline
        self.threads[cam.id] = thread
        thread.start()

    def stop_camera(self, camera_id: str):
        pipeline = self.pipelines.pop(camera_id, None)
        thread = self.threads.pop(camera_id, None)
        if pipeline:
            pipeline.stop()
        if thread and thread.is_alive():
            thread.join(timeout=10)

    def reload_camera(self, camera_id: str):
        """Перезапуск камеры после изменения настроек."""
        self.stop_camera(camera_id)
        session = db.SessionLocal()
        try:
            cam = session.query(CameraModel).filter(CameraModel.id == camera_id).first()
            if cam and cam.enabled:
                self.start_camera(cam)
        finally:
            session.close()

    def get_pipeline(self, camera_id: str) -> Optional[CameraPipeline]:
        return self.pipelines.get(camera_id)

    def is_running(self, camera_id: str) -> bool:
        return camera_id in self.pipelines

    def shutdown_all(self):
        for cam_id in list(self.pipelines.keys()):
            self.stop_camera(cam_id)

    # ── Колбэки от пайплайнов ──────────────────────────────

    def _on_event_start(
        self,
        camera_id: str,
        video_path: Optional[Path],
        thumb_path: Optional[Path],
        detections: list,
    ):
        """Вызывается из потока пайплайна при старте записи."""
        session = db.SessionLocal()
        try:
            classes = sorted({d.label for d in detections})
            event = EventModel(
                camera_id=camera_id,
                started_at=datetime.utcnow(),
                classes=classes,
                video_path=str(video_path) if video_path else None,
                thumbnail_path=str(thumb_path) if thumb_path else None,
            )
            session.add(event)
            session.commit()
            session.refresh(event)

            self._broadcast({
                "type": "event_start",
                "camera_id": camera_id,
                "event_id": event.id,
                "classes": classes,
            })
        finally:
            session.close()

    def _on_event_stop(
        self,
        camera_id: str,
        video_path: Optional[Path],
        duration: float,
        classes: list,
    ):
        """Вызывается из потока пайплайна при окончании записи."""
        session = db.SessionLocal()
        try:
            # Последнее незакрытое событие этой камеры
            event = (
                session.query(EventModel)
                .filter(
                    EventModel.camera_id == camera_id,
                    EventModel.ended_at == None,
                )
                .order_by(EventModel.id.desc())
                .first()
            )
            if event:
                event.ended_at = datetime.utcnow()
                event.duration_seconds = round(duration, 1)
                event.classes = sorted(set(event.classes or []) | set(classes))
                if video_path:
                    event.video_path = str(video_path)
                session.commit()

                self._broadcast({
                    "type": "event_end",
                    "camera_id": camera_id,
                    "event_id": event.id,
                    "duration": event.duration_seconds,
                    "classes": event.classes,
                })
        finally:
            session.close()

    def _broadcast(self, message: dict):
        if self._broadcast_fn:
            self._broadcast_fn(message)

    # ── Конвертация ORM → CameraConfig ─────────────────────

    def _to_camera_config(self, cam: CameraModel) -> CameraConfig:
        source_str = str(cam.source)
        source = int(source_str) if source_str.isdigit() else source_str
        return CameraConfig(
            id=cam.id,
            name=cam.name,
            source=source,
            enabled=cam.enabled,
            target_classes=list(cam.target_classes or []),
            ignore_classes=list(cam.ignore_classes or []),
            min_confidence=cam.min_confidence,
            min_motion_area=cam.min_motion_area,
            record_seconds_after=cam.record_seconds_after,
            prebuffer_seconds=cam.prebuffer_seconds,
            rois=[tuple(r) for r in (cam.rois or [])],
        )
