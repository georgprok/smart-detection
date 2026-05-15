"""Запись событий в mp4-файлы + thumbnail."""
import time
from pathlib import Path
from typing import List, Optional, Tuple
import cv2
import numpy as np


class EventRecorder:
    """Управляет записью одного события.

    start() → (video_path, thumb_path)
    write() → пишет кадры
    stop()  → (video_path, duration_seconds)
    """

    def __init__(self, output_dir: Path, camera_id: str, fps: float):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True, parents=True)
        self.camera_id = camera_id
        self.fps = fps

        self.writer: Optional[cv2.VideoWriter] = None
        self.current_path: Optional[Path] = None
        self.thumb_path: Optional[Path] = None
        self.started_at: Optional[float] = None

    def is_recording(self) -> bool:
        return self.writer is not None

    def start(
        self,
        prebuffer_frames: List[np.ndarray],
        frame_shape: tuple,
    ) -> Tuple[Path, Optional[Path]]:
        """Создаёт mp4 файл, пишет pre-buffer. Возвращает (видео, thumbnail)."""
        ts = time.strftime("%Y%m%d_%H%M%S")
        path = self.output_dir / f"{self.camera_id}_event_{ts}.mp4"

        h, w = frame_shape[:2]
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        self.writer = cv2.VideoWriter(str(path), fourcc, self.fps, (w, h))

        for frame in prebuffer_frames:
            self.writer.write(frame)

        # Thumbnail = последний кадр pre-buffer'а (момент прямо перед событием)
        self.thumb_path = None
        if prebuffer_frames:
            thumb_path = path.with_suffix(".jpg")
            cv2.imwrite(str(thumb_path), prebuffer_frames[-1])
            self.thumb_path = thumb_path

        self.current_path = path
        self.started_at = time.time()
        return path, self.thumb_path

    def write(self, frame: np.ndarray):
        if self.writer is not None:
            self.writer.write(frame)

    def stop(self) -> Tuple[Optional[Path], float]:
        """Закрывает файл. Возвращает (путь, длительность в секундах)."""
        if self.writer is None:
            return None, 0.0

        duration = time.time() - self.started_at if self.started_at else 0.0
        self.writer.release()

        path = self.current_path
        self.writer = None
        self.current_path = None
        self.started_at = None
        return path, duration
