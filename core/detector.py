"""Обёртка над YOLO с фильтрацией по классам и confidence."""
from dataclasses import dataclass
from typing import List, Set, Tuple
import numpy as np

from ultralytics import YOLO


@dataclass
class Detection:
    """Одна детекция объекта в кадре."""
    label: str
    confidence: float
    bbox: Tuple[float, float, float, float]  # (x1, y1, x2, y2)
    track_id: int = -1  # будет заполнено на этапе 2 (трекинг)


class Detector:
    def __init__(
        self,
        model_path: str = "yolov8s.pt",
        target_classes: Set[str] = None,
        ignore_classes: Set[str] = None,
        min_confidence: float = 0.35,
    ):
        self.model = YOLO(model_path)
        self.target_classes = set(target_classes) if target_classes else set()
        self.ignore_classes = set(ignore_classes) if ignore_classes else set()
        self.min_confidence = min_confidence

    def detect(self, frame: np.ndarray) -> List[Detection]:
        """Прогоняет YOLO, отфильтровывает по target/ignore классам."""
        results = self.model.predict(frame, verbose=False, conf=self.min_confidence)

        detections: List[Detection] = []
        for r in results:
            for box in r.boxes:
                cls_id = int(box.cls[0].item())
                label = self.model.names[cls_id]

                if self.ignore_classes and label in self.ignore_classes:
                    continue
                if self.target_classes and label not in self.target_classes:
                    continue

                conf = float(box.conf[0].item())
                xyxy = box.xyxy[0].tolist()
                detections.append(Detection(
                    label=label,
                    confidence=conf,
                    bbox=(xyxy[0], xyxy[1], xyxy[2], xyxy[3]),
                ))
        return detections
