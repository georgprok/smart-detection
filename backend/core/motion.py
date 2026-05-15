"""Motion detection через MOG2 — простой и быстрый gate перед YOLO."""
from typing import List, Tuple
import cv2
import numpy as np


class MotionDetector:
    """Background subtraction. Возвращает маску и регионы движения."""

    def __init__(self, min_area: int = 900):
        self.min_area = min_area
        self.bg = cv2.createBackgroundSubtractorMOG2(
            history=500, varThreshold=24, detectShadows=True
        )
        self.kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))

    def process(self, frame: np.ndarray) -> Tuple[np.ndarray, List[Tuple[int, int, int, int]]]:
        """
        Returns:
            (mask, regions) где mask — бинарная маска движения,
            regions — список bbox [(x1, y1, x2, y2), ...]
        """
        fg = self.bg.apply(frame)
        # Убираем тени (значение 127) и шум
        _, fg = cv2.threshold(fg, 200, 255, cv2.THRESH_BINARY)
        fg = cv2.medianBlur(fg, 5)
        fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, self.kernel)
        fg = cv2.dilate(fg, self.kernel, iterations=2)

        contours, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        regions = []
        for c in contours:
            if cv2.contourArea(c) < self.min_area:
                continue
            x, y, w, h = cv2.boundingRect(c)
            regions.append((x, y, x + w, y + h))

        return fg, regions

    @staticmethod
    def bbox_intersects_mask(bbox: Tuple[float, float, float, float], mask: np.ndarray) -> bool:
        """Проверяет, есть ли движение внутри bbox."""
        x1, y1, x2, y2 = [max(0, int(v)) for v in bbox]
        roi = mask[y1:y2, x1:x2]
        if roi.size == 0:
            return False
        return cv2.countNonZero(roi) > 0
