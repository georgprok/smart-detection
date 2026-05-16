from typing import List, Tuple

RelROI = Tuple[float, float, float, float]
PxBBox = Tuple[float, float, float, float]


class ROIFilter:
    def __init__(self, rois: List[RelROI]):
        self.rois = rois

    def is_active(self) -> bool:
        return len(self.rois) > 0

    def to_pixels(self, frame_w: int, frame_h: int) -> List[PxBBox]:
        result = []
        for x, y, w, h in self.rois:
            x1 = x * frame_w
            y1 = y * frame_h
            x2 = (x + w) * frame_w
            y2 = (y + h) * frame_h
            result.append((x1, y1, x2, y2))
        return result

    def bbox_in_rois(self, bbox: PxBBox, frame_w: int, frame_h: int) -> bool:
        if not self.rois:
            return True

        px_rois = self.to_pixels(frame_w, frame_h)
        bbox_area = max(1.0, (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]))

        for roi in px_rois:
            ix1 = max(bbox[0], roi[0])
            iy1 = max(bbox[1], roi[1])
            ix2 = min(bbox[2], roi[2])
            iy2 = min(bbox[3], roi[3])

            if ix2 <= ix1 or iy2 <= iy1:
                continue

            inter_area = (ix2 - ix1) * (iy2 - iy1)
            if inter_area / bbox_area >= 0.3:
                return True

            cx = (bbox[0] + bbox[2]) / 2
            cy = (bbox[1] + bbox[3]) / 2
            if roi[0] <= cx <= roi[2] and roi[1] <= cy <= roi[3]:
                return True

        return False
