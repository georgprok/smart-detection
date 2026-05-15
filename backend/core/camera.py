"""Захват кадров с камеры (вебка/RTSP) с pre-buffer'ом."""
from collections import deque
from typing import Optional, Union
import cv2
import numpy as np


class Camera:
    """Обёртка над cv2.VideoCapture с pre-buffer'ом и ресайзом."""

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

        # FPS источника. Многие камеры/файлы возвращают 0 или NaN — фолбэк 20.
        fps = self.cap.get(cv2.CAP_PROP_FPS)
        if not fps or fps != fps or fps < 1:
            fps = 20.0
        self.fps = float(fps)

        # Pre-buffer хранит последние N секунд кадров
        buffer_size = int(self.fps * prebuffer_seconds)
        self.prebuffer = deque(maxlen=buffer_size)

    def read(self) -> Optional[np.ndarray]:
        """Читает следующий кадр. None если поток закончился."""
        ok, frame = self.cap.read()
        if not ok or frame is None:
            return None

        # Ресайз по ширине с сохранением соотношения сторон
        if self.frame_width:
            h, w = frame.shape[:2]
            if w != self.frame_width:
                scale = self.frame_width / float(w)
                frame = cv2.resize(frame, (self.frame_width, int(h * scale)))

        # Кладём копию в pre-buffer (важно: копия, иначе перезапишется)
        self.prebuffer.append(frame.copy())
        return frame

    def get_prebuffer(self) -> list[np.ndarray]:
        """Возвращает все кадры из pre-buffer'а (для записи 'до' события)."""
        return list(self.prebuffer)

    def release(self):
        self.cap.release()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.release()
