"""ByteTrack трекинг через ultralytics .track()."""
from typing import List
import numpy as np

from core.detector import Detector, Detection


class ObjectTracker:
    """Обёртка над ByteTrack — добавляет track_id к детекциям."""

    def __init__(self, detector: Detector):
        self.detector = detector

    def track(self, frame: np.ndarray) -> List[Detection]:
        """Прогоняет трекер, возвращает детекции с заполненным track_id."""
        results = self.detector.model.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            verbose=False,
            conf=self.detector.min_confidence,
        )

        detections: List[Detection] = []
        for r in results:
            if r.boxes is None:
                continue
            for box in r.boxes:
                cls_id = int(box.cls[0].item())
                label = self.detector.model.names[cls_id]

                if self.detector.ignore_classes and label in self.detector.ignore_classes:
                    continue
                if self.detector.target_classes and label not in self.detector.target_classes:
                    continue

                conf = float(box.conf[0].item())
                xyxy = box.xyxy[0].tolist()
                track_id = int(box.id[0].item()) if box.id is not None else -1

                detections.append(Detection(
                    label=label,
                    confidence=conf,
                    bbox=(xyxy[0], xyxy[1], xyxy[2], xyxy[3]),
                    track_id=track_id,
                ))

        return detections
