"""WebSocket — broadcast событий камер в браузер."""
import asyncio
import json
from typing import List, Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["websocket"])

# Хранит asyncio event loop, чтобы потоки пайплайнов могли постить в него
_loop: Optional[asyncio.AbstractEventLoop] = None


class ConnectionManager:
    def __init__(self):
        self._connections: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self._connections.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self._connections:
            self._connections.remove(ws)

    async def broadcast(self, message: dict):
        text = json.dumps(message, ensure_ascii=False, default=str)
        dead = []
        for ws in self._connections:
            try:
                await ws.send_text(text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


ws_manager = ConnectionManager()


def set_event_loop(loop: asyncio.AbstractEventLoop):
    global _loop
    _loop = loop


def broadcast_from_thread(message: dict):
    """Вызывается из потока пайплайна (не asyncio). Постит в event loop."""
    if _loop and not _loop.is_closed():
        asyncio.run_coroutine_threadsafe(ws_manager.broadcast(message), _loop)


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws_manager.connect(ws)
    try:
        while True:
            # Просто держим соединение, данные клиента нам не нужны
            await ws.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(ws)
