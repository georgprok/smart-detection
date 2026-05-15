"""Загрузка и валидация конфигурации из YAML."""
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Tuple, Union
import yaml


@dataclass
class CameraConfig:
    id: str
    name: str
    source: Union[int, str]        # 0 для вебки или RTSP URL
    enabled: bool = True

    target_classes: List[str] = field(default_factory=lambda: ["person"])
    ignore_classes: List[str] = field(default_factory=list)

    min_confidence: float = 0.35
    min_motion_area: int = 900

    record_seconds_after: int = 10
    prebuffer_seconds: int = 3

    # Каждая ROI: (x, y, w, h) в относительных координатах 0..1
    rois: List[Tuple[float, float, float, float]] = field(default_factory=list)


@dataclass
class AppConfig:
    model: str = "yolo11s.pt"
    output_dir: Path = field(default_factory=lambda: Path("records"))
    frame_width: int = 960
    db_path: str = "app.db"
    host: str = "0.0.0.0"
    port: int = 8000
    cameras: List[CameraConfig] = field(default_factory=list)


def load_config(path: str = "config.yaml") -> AppConfig:
    """Читает YAML и возвращает структурированный конфиг."""
    with open(path, "r", encoding="utf-8") as f:
        raw = yaml.safe_load(f)

    cameras = []
    for c in raw.get("cameras", []):
        rois = [tuple(r) for r in c.get("rois", [])]
        cameras.append(CameraConfig(
            id=c["id"],
            name=c["name"],
            source=c["source"],
            enabled=c.get("enabled", True),
            target_classes=c.get("target_classes", ["person"]),
            ignore_classes=c.get("ignore_classes", []),
            min_confidence=c.get("min_confidence", 0.35),
            min_motion_area=c.get("min_motion_area", 900),
            record_seconds_after=c.get("record_seconds_after", 10),
            prebuffer_seconds=c.get("prebuffer_seconds", 3),
            rois=rois,
        ))

    return AppConfig(
        model=raw.get("model", "yolo11s.pt"),
        output_dir=Path(raw.get("output_dir", "records")),
        frame_width=raw.get("frame_width", 960),
        db_path=raw.get("db_path", "app.db"),
        host=raw.get("host", "0.0.0.0"),
        port=raw.get("port", 8000),
        cameras=cameras,
    )
