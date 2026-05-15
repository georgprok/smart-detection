"""MJPEG live-поток и одиночный снапшот."""
import asyncio

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response, StreamingResponse

from api.manager import CameraManager

router = APIRouter(prefix="/api/cameras", tags=["stream"])


async def _mjpeg_generator(camera_id: str):
    """Генерирует multipart/x-mixed-replace кадры."""
    manager = CameraManager()
    while True:
        pipeline = manager.get_pipeline(camera_id)
        if pipeline is None:
            break

        frame_bytes = pipeline.get_latest_frame()
        if frame_bytes:
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n"
                + frame_bytes
                + b"\r\n"
            )

        await asyncio.sleep(0.04)   # ~25 fps


@router.get("/{camera_id}/stream.mjpg")
async def mjpeg_stream(camera_id: str):
    """Live MJPEG поток с оверлеями детекций и ROI."""
    if not CameraManager().get_pipeline(camera_id):
        raise HTTPException(404, "Камера не запущена")

    return StreamingResponse(
        _mjpeg_generator(camera_id),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@router.get("/{camera_id}/snapshot.jpg")
async def snapshot(camera_id: str):
    """Один кадр в JPEG."""
    pipeline = CameraManager().get_pipeline(camera_id)
    if not pipeline:
        raise HTTPException(404, "Камера не запущена")

    frame_bytes = pipeline.get_latest_frame()
    if not frame_bytes:
        raise HTTPException(503, "Кадр ещё не готов, повторите запрос")

    return Response(content=frame_bytes, media_type="image/jpeg")
