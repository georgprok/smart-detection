"""Зоны отслеживания (Region Of Interest).

ROI задаются в относительных координатах (0..1) от размеров кадра,
чтобы конфиг работал при любом разрешении.
"""
from typing import List, Tuple


# Тип для ROI: (x, y, w, h) в относительных координатах 0..1
RelROI = Tuple[float, float, float, float]
# Тип для bbox: (x1, y1, x2, y2) в пикселях
PxBBox = Tuple[float, float, float, float]


class ROIFilter:
    """Проверяет, попадает ли детекция в одну из заданных зон.

    Пустой список зон = весь кадр (детектим везде).
    """

    def __init__(self, rois: List[RelROI]):
        self.rois = rois

    def is_active(self) -> bool:
        """Заданы ли вообще зоны (или работаем по всему кадру)."""
        return len(self.rois) > 0

    def to_pixels(self, frame_w: int, frame_h: int) -> List[PxBBox]:
        """Конвертирует ROI из относительных в пиксельные координаты."""
        result = []
        for x, y, w, h in self.rois:
            x1 = x * frame_w
            y1 = y * frame_h
            x2 = (x + w) * frame_w
            y2 = (y + h) * frame_h
            result.append((x1, y1, x2, y2))
        return result

    def bbox_in_rois(self, bbox: PxBBox, frame_w: int, frame_h: int) -> bool:
        """
        Проверяет, пересекается ли bbox хотя бы с одной ROI.
        Если ROI не заданы — возвращает True (отслеживаем весь кадр).

        Логика: считаем что объект "в зоне", если центр его bbox внутри зоны,
        ИЛИ если bbox пересекается с зоной более чем на 30% своей площади.
        Это устойчивее, чем просто пересечение углов — крупный объект
        частично в зоне всё равно засчитается.
        """
        if not self.rois:
            return True

        px_rois = self.to_pixels(frame_w, frame_h)
        bbox_area = max(1.0, (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]))

        for roi in px_rois:
            # Площадь пересечения bbox и ROI
            ix1 = max(bbox[0], roi[0])
            iy1 = max(bbox[1], roi[1])
            ix2 = min(bbox[2], roi[2])
            iy2 = min(bbox[3], roi[3])

            if ix2 <= ix1 or iy2 <= iy1:
                continue  # нет пересечения

            inter_area = (ix2 - ix1) * (iy2 - iy1)
            overlap_ratio = inter_area / bbox_area

            if overlap_ratio >= 0.3:
                return True

            # Также проверяем по центру bbox
            cx = (bbox[0] + bbox[2]) / 2
            cy = (bbox[1] + bbox[3]) / 2
            if roi[0] <= cx <= roi[2] and roi[1] <= cy <= roi[3]:
                return True

        return False
