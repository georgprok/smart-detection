"""Оркестратор одной камеры — работает в отдельном потоке для API."""
import threading
import time
from typing import Callable, List, Optional
import cv2
import numpy as np

from core.config import CameraConfig
from core.camera import Camera
from core.motion import MotionDetector
from core.detector import Detector, Detection
from core.tracker import ObjectTracker
from core.recorder import EventRecorder
from core.roi import ROIFilter


class CameraPipeline:

    def __init__(
        self,
        cfg: CameraConfig,
        model_path: str,
        output_dir,
        frame_width: int = 960,
        on_event_start: Optional[Callable] = None,
        on_event_stop: Optional[Callable] = None,
    ):
        self.cfg = cfg
        # Колбэки для записи событий в БД (реализованы в CameraManager)
        self.on_event_start = on_event_start or (lambda *a: None)
        self.on_event_stop = on_event_stop or (lambda *a: None)

        self.camera = Camera(
            source=cfg.source,
            frame_width=frame_width,
            prebuffer_seconds=cfg.prebuffer_seconds,
        )
        self.motion = MotionDetector(min_area=cfg.min_motion_area)
        detector = Detector(
            model_path=model_path,
            target_classes=set(cfg.target_classes),
            ignore_classes=set(cfg.ignore_classes),
            min_confidence=cfg.min_confidence,
        )
        self.tracker = ObjectTracker(detector)
        self.roi_filter = ROIFilter(cfg.rois)
        self.recorder = EventRecorder(
            output_dir=output_dir,
            camera_id=cfg.id,
            fps=self.camera.fps,
        )

        self._stop_event = threading.Event()
        self._latest_jpeg: Optional[bytes] = None
        self._jpeg_lock = threading.Lock()

        self.last_trigger_time: float = 0.0
        self._classes_seen: set = set()

    def run(self):
        """Главный цикл. Запускается через threading.Thread."""
        print(f"[{self.cfg.id}] старт | источник: {self.cfg.source} | fps: {self.camera.fps:.1f}")
        try:
            while not self._stop_event.is_set():
                frame = self.camera.read()
                if frame is None:
                    print(f"[{self.cfg.id}] поток закончился")
                    break

                display = frame.copy()
                self._process_frame(frame, display)
                self._store_jpeg(display)

        finally:
            if self.recorder.is_recording():
                path, duration = self.recorder.stop()
                self.on_event_stop(self.cfg.id, path, duration, list(self._classes_seen))
            self.camera.release()
            print(f"[{self.cfg.id}] остановлен")

    def stop(self):
        """Сигнал на завершение цикла."""
        self._stop_event.set()

    def get_latest_frame(self) -> Optional[bytes]:
        """Последний JPEG кадр с оверлеями — для MJPEG стрима."""
        with self._jpeg_lock:
            return self._latest_jpeg

    # ──────────────────────────────────────────────────────────
    # Внутренняя логика
    # ──────────────────────────────────────────────────────────

    def _process_frame(self, frame: np.ndarray, display: np.ndarray):
        mask, motion_regions = self.motion.process(frame)

        detections: List[Detection] = []
        if motion_regions:
            detections = self.tracker.track(frame)

        h, w = frame.shape[:2]
        valid_detections: List[Detection] = []

        for det in detections:
            in_motion = self.motion.bbox_intersects_mask(det.bbox, mask)
            in_roi = self.roi_filter.bbox_in_rois(det.bbox, w, h)

            status = "valid" if (in_motion and in_roi) else (
                "out_of_roi" if in_motion else "no_motion"
            )
            self._draw_detection(display, det, status)

            if in_motion and in_roi:
                valid_detections.append(det)
                self._classes_seen.add(det.label)

        now = time.time()
        triggered = bool(valid_detections)

        if triggered:
            self.last_trigger_time = now
            if not self.recorder.is_recording():
                self._classes_seen = {d.label for d in valid_detections}
                path, thumb_path = self.recorder.start(
                    self.camera.get_prebuffer(), frame.shape
                )
                self.on_event_start(self.cfg.id, path, thumb_path, valid_detections)

        if self.recorder.is_recording():
            self.recorder.write(frame)
            if now - self.last_trigger_time > self.cfg.record_seconds_after:
                path, duration = self.recorder.stop()
                self.on_event_stop(self.cfg.id, path, duration, list(self._classes_seen))
                self._classes_seen = set()

        self._draw_overlays(display)

    def _draw_detection(self, display: np.ndarray, det: Detection, status: str):
        colors = {
            "valid":      (0, 255, 0),
            "out_of_roi": (128, 128, 128),
            "no_motion":  (0, 128, 255),
        }
        color = colors.get(status, (255, 255, 255))
        x1, y1, x2, y2 = [int(v) for v in det.bbox]
        thickness = 2 if status == "valid" else 1
        cv2.rectangle(display, (x1, y1), (x2, y2), color, thickness)

        label = f"{det.label} {det.confidence:.2f}"
        if det.track_id >= 0:
            label += f" #{det.track_id}"
        cv2.putText(display, label, (x1, max(20, y1 - 6)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1)

    def _draw_overlays(self, display: np.ndarray):
        h, w = display.shape[:2]

        if self.roi_filter.is_active():
            for roi in self.roi_filter.to_pixels(w, h):
                x1, y1, x2, y2 = [int(v) for v in roi]
                cv2.rectangle(display, (x1, y1), (x2, y2), (0, 220, 255), 2)
                cv2.putText(display, "ROI", (x1 + 4, y1 + 18),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 220, 255), 1)

        if self.recorder.is_recording():
            remaining = self.cfg.record_seconds_after - (time.time() - self.last_trigger_time)
            cv2.putText(display, f"REC {max(0, remaining):.1f}s",
                        (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
            cv2.circle(display, (w - 25, 25), 8, (0, 0, 255), -1)

    def _store_jpeg(self, display: np.ndarray):
        ok, buf = cv2.imencode(".jpg", display, [cv2.IMWRITE_JPEG_QUALITY, 70])
        if ok:
            with self._jpeg_lock:
                self._latest_jpeg = buf.tobytes()
