"""Главный оркестратор: камера → motion → YOLO → ROI → запись."""
import time
from typing import Optional
import cv2

from core.config import CameraConfig
from core.camera import Camera
from core.motion import MotionDetector
from core.detector import Detector
from core.recorder import EventRecorder
from core.roi import ROIFilter


class CameraPipeline:
    """Полная обработка одной камеры."""

    def __init__(
        self,
        cfg: CameraConfig,
        model_path: str,
        output_dir,
        frame_width: int = 960,
        show_window: bool = True,
    ):
        self.cfg = cfg
        self.show_window = show_window

        self.camera = Camera(
            source=cfg.source,
            frame_width=frame_width,
            prebuffer_seconds=cfg.prebuffer_seconds,
        )
        self.motion = MotionDetector(min_area=cfg.min_motion_area)
        self.detector = Detector(
            model_path=model_path,
            target_classes=set(cfg.target_classes),
            ignore_classes=set(cfg.ignore_classes),
            min_confidence=cfg.min_confidence,
        )
        self.roi_filter = ROIFilter(cfg.rois)
        self.recorder = EventRecorder(
            output_dir=output_dir,
            camera_id=cfg.id,
            fps=self.camera.fps,
        )

        self.last_trigger_time: float = 0.0

    def run(self):
        """Главный цикл обработки кадров."""
        print(f"[{self.cfg.id}] старт. источник: {self.cfg.source}, fps: {self.camera.fps:.1f}")
        print(f"[{self.cfg.id}] цели: {self.cfg.target_classes}, ROI: {len(self.cfg.rois)} зон(а)")

        try:
            while True:
                frame = self.camera.read()
                if frame is None:
                    print(f"[{self.cfg.id}] поток закончился")
                    break

                display = frame.copy() if self.show_window else None
                self._process_frame(frame, display)

                if self.show_window:
                    self._draw_overlays(display)
                    cv2.imshow(f"{self.cfg.id} - {self.cfg.name}", display)
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        break
        finally:
            if self.recorder.is_recording():
                self.recorder.stop()
            self.camera.release()
            if self.show_window:
                cv2.destroyAllWindows()

    def _process_frame(self, frame, display=None):
        """Обработка одного кадра."""
        # 1) Motion gate — детектим только если есть движение
        mask, motion_regions = self.motion.process(frame)

        # 2) Если движение есть — пускаем YOLO
        triggered = False
        detections = []
        if motion_regions:
            detections = self.detector.detect(frame)

        # 3) Фильтруем детекции: должна пересекаться с motion И быть в ROI
        h, w = frame.shape[:2]
        valid_detections = []
        for det in detections:
            in_motion = self.motion.bbox_intersects_mask(det.bbox, mask)
            in_roi = self.roi_filter.bbox_in_rois(det.bbox, w, h)

            # Для отрисовки сохраним статус
            det_status = "valid" if (in_motion and in_roi) else (
                "out_of_roi" if in_motion else "no_motion"
            )

            if display is not None:
                self._draw_detection(display, det, det_status)

            if in_motion and in_roi:
                valid_detections.append(det)
                triggered = True

        # 4) Управление записью
        now = time.time()
        if triggered:
            self.last_trigger_time = now
            if not self.recorder.is_recording():
                path = self.recorder.start(
                    self.camera.get_prebuffer(),
                    frame.shape,
                )
                labels = sorted({d.label for d in valid_detections})
                print(f"[{self.cfg.id}] start {path.name} | {labels}")

        if self.recorder.is_recording():
            self.recorder.write(frame)
            # Останавливаем если давно не было детекций
            if now - self.last_trigger_time > self.cfg.record_seconds_after:
                path = self.recorder.stop()
                print(f"[{self.cfg.id}] stop  {path.name}")

    def _draw_detection(self, display, det, status: str):
        """Рисует bbox детекции на превью с цветовой маркировкой."""
        colors = {
            "valid":       (0, 255, 0),    # зелёный — в ROI и движется
            "out_of_roi":  (128, 128, 128),# серый — вне зоны
            "no_motion":   (0, 128, 255),  # оранжевый — без движения
        }
        color = colors.get(status, (255, 255, 255))
        x1, y1, x2, y2 = [int(v) for v in det.bbox]
        thickness = 2 if status == "valid" else 1
        cv2.rectangle(display, (x1, y1), (x2, y2), color, thickness)
        cv2.putText(
            display, f"{det.label} {det.confidence:.2f}",
            (x1, max(20, y1 - 6)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1,
        )

    def _draw_overlays(self, display):
        """Рисует ROI зоны, статус записи."""
        h, w = display.shape[:2]

        # ROI зоны (жёлтые, как в мокапе)
        if self.roi_filter.is_active():
            for roi in self.roi_filter.to_pixels(w, h):
                x1, y1, x2, y2 = [int(v) for v in roi]
                cv2.rectangle(display, (x1, y1), (x2, y2), (0, 220, 255), 2)
                cv2.putText(display, "ROI", (x1 + 4, y1 + 18),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 220, 255), 1)
        else:
            cv2.putText(display, "ROI: full frame", (10, h - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 220, 255), 1)

        # Статус записи
        if self.recorder.is_recording():
            remaining = self.cfg.record_seconds_after - (time.time() - self.last_trigger_time)
            cv2.putText(display, f"REC {max(0, remaining):.1f}s",
                        (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
            # Красный кружок
            cv2.circle(display, (w - 25, 25), 8, (0, 0, 255), -1)
