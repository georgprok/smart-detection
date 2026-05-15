"""Запись событий в mp4-файлы."""
import time
from pathlib import Path
from typing import List, Optional
import cv2
import numpy as np


class EventRecorder:
    """Управляет записью одного события.

    Логика:
    - start(prebuffer): открыть файл, записать pre-buffer кадры
    - write(frame): добавить кадр в текущую запись
    - stop(): закрыть файл, вернуть путь
    """

    def __init__(self, output_dir: Path, camera_id: str, fps: float):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True, parents=True)
        self.camera_id = camera_id
        self.fps = fps

        self.writer: Optional[cv2.VideoWriter] = None
        self.current_path: Optional[Path] = None
        self.frame_count: int = 0
        self.started_at: Optional[float] = None

    def is_recording(self) -> bool:
        return self.writer is not None

    def start(self, prebuffer_frames: List[np.ndarray], frame_shape: tuple) -> Path:
        """Создаёт новый файл и пишет туда pre-buffer."""
        ts = time.strftime("%Y%m%d_%H%M%S")
        filename = f"{self.camera_id}_event_{ts}.mp4"
        path = self.output_dir / filename

        h, w = frame_shape[:2]
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        self.writer = cv2.VideoWriter(str(path), fourcc, self.fps, (w, h))

        for frame in prebuffer_frames:
            self.writer.write(frame)

        self.current_path = path
        self.frame_count = len(prebuffer_frames)
        self.started_at = time.time()
        return path

    def write(self, frame: np.ndarray):
        if self.writer is not None:
            self.writer.write(frame)
            self.frame_count += 1

    def stop(self) -> Optional[Path]:
        """Закрывает файл, возвращает путь к записи."""
        if self.writer is None:
            return None
        self.writer.release()
        path = self.current_path
        self.writer = None
        self.current_path = None
        return path
