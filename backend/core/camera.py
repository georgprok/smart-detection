from collections import deque
from typing import Optional, Union
import cv2
import numpy as np


class Camera:
    def __init__(
        self,
        source: Union[int, str],
        frame_width: Optional[int] = 960,
        prebuffer_seconds: int = 3,
    ):
        self.source = source
        self.frame_width = frame_width

        self.cap = cv2.VideoCapture(source)
        if not self.cap.isOpened():
            raise RuntimeError(f"Не удалось открыть источник: {source}")

        fps = self.cap.get(cv2.CAP_PROP_FPS)
        if not fps or fps != fps or fps < 1:
            fps = 20.0
        self.fps = float(fps)

        buffer_size = int(self.fps * prebuffer_seconds)
        self.prebuffer = deque(maxlen=buffer_size)

    def read(self) -> Optional[np.ndarray]:
        ok, frame = self.cap.read()
        if not ok or frame is None:
            return None

        if self.frame_width:
            h, w = frame.shape[:2]
            if w != self.frame_width:
                scale = self.frame_width / float(w)
                frame = cv2.resize(frame, (self.frame_width, int(h * scale)))

        self.prebuffer.append(frame.copy())
        return frame

    def get_prebuffer(self) -> list[np.ndarray]:
        return list(self.prebuffer)

    def release(self):
        self.cap.release()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.release()
