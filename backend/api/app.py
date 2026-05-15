"""FastAPI приложение: CORS, роуты, lifecycle."""
import asyncio

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.db import init_db
from api.manager import CameraManager
from api.routes.cameras import router as cameras_router
from api.routes.events import router as events_router
from api.routes.stream import router as stream_router
from api.routes.ws import router as ws_router, set_event_loop, broadcast_from_thread
from core.config import load_config

# Грузим конфиг один раз при импорте модуля
app_cfg = load_config("config.yaml")

app = FastAPI(title="SENTINEL.VMS", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cameras_router)
app.include_router(events_router)
app.include_router(stream_router)
app.include_router(ws_router)


@app.on_event("startup")
async def startup():
    init_db(app_cfg.db_path)

    loop = asyncio.get_event_loop()
    set_event_loop(loop)

    manager = CameraManager()
    manager.configure(app_cfg, broadcast_fn=broadcast_from_thread)
    manager.start_all_enabled()


@app.on_event("shutdown")
async def shutdown():
    CameraManager().shutdown_all()
