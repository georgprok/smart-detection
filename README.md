# SENTINEL.VMS — Умная система видеозаписи

Система видеонаблюдения с интеллектуальным обнаружением событий. Записывает только тогда, когда происходит что-то интересное: движение + детекция нужных объектов (YOLO11). Веб-интерфейс для просмотра записей, настройки зон отслеживания и управления камерами в реальном времени.

Аналог [Frigate](https://frigate.video/) / Shinobi, но компактнее и без лишней сложности. Создан как студенческий проект в МИЭМ НИУ ВШЭ.

Документация разработчика находится в файле `DEVELOPER.md`  
Документация пользователя находится в файле `USER_GUIDE.md`

---

## Как это работает

1. **Захват**: RTSP-поток или USB-вебкамера → ресайз до рабочего разрешения
2. **Motion gate**: MOG2 фоновая субтракция — пускаем YOLO только при движении
3. **Детекция**: YOLO11 ищет объекты из заданных классов (person, car, dog...)
4. **ROI-фильтрация**: учитываем только детекции в заданных зонах кадра
5. **Запись**: событие = pre-buffer (3 сек до) + активная фаза + хвост (10 сек после)
6. **Уведомления**: мгновенный push через WebSocket в браузер

---

## Стек технологий

| Слой     | Технологии                                                              |
| -------- | ----------------------------------------------------------------------- |
| Backend  | Python 3.11, FastAPI, SQLite (SQLAlchemy), OpenCV, YOLO11 (Ultralytics) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui                     |
| Деплой   | Docker, docker-compose                                                  |

---

## Требования

- Python 3.10+
- Node.js 18+
- Опционально: NVIDIA GPU с CUDA (ускоряет YOLO в ~5-10x)

---

## Установка и запуск (dev-режим)

**Backend:**

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Сервер запустится на [http://localhost:8000](http://localhost:8000).  
Swagger UI: [http://localhost:8000/docs](http://localhost:8000/docs)

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Интерфейс откроется на [http://localhost:5173](http://localhost:5173).

---

## Запуск через Docker

```bash
docker-compose up --build
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:8000](http://localhost:8000)

Записи сохраняются в `backend/records/`, база данных — `backend/app.db`.

---

## Структура проекта

```text
smart-motion-recorder/
├── backend/
│   ├── main.py              # точка входа FastAPI + uvicorn
│   ├── config.yaml          # пример конфига (камеры, модель)
│   ├── requirements.txt
│   ├── core/                # ML/видео ядро
│   │   ├── camera.py        # захват + pre-buffer
│   │   ├── motion.py        # MOG2 детекция движения
│   │   ├── detector.py      # YOLO11 обёртка
│   │   ├── tracker.py       # ByteTrack трекинг
│   │   ├── roi.py           # фильтрация по зонам
│   │   ├── recorder.py      # запись событий в mp4
│   │   ├── pipeline.py      # оркестратор одной камеры
│   │   └── config.py        # загрузка YAML конфига
│   ├── api/                 # FastAPI
│   │   ├── app.py           # приложение + CORS + роуты
│   │   ├── db.py            # SQLite через SQLAlchemy
│   │   ├── models.py        # ORM модели (Camera, Event)
│   │   ├── schemas.py       # Pydantic схемы
│   │   ├── manager.py       # управление пайплайнами камер
│   │   └── routes/
│   │       ├── cameras.py   # CRUD камер
│   │       ├── events.py    # архив событий
│   │       ├── stream.py    # MJPEG превью
│   │       └── ws.py        # WebSocket уведомления
│   └── records/             # mp4 файлы событий (gitignore)
└── frontend/
    └── src/
        ├── pages/           # Dashboard, Cameras, Events, Settings
        ├── components/      # Layout, ROIEditor, VideoPlayer...
        ├── api/             # axios клиент, WS клиент
        └── stores/          # zustand (уведомления)
```

---

## Ключевые возможности

- **Live MJPEG превью** всех камер с наложенными bbox и ROI зонами
- **Рисование зон** (ROI) прямо поверх превью в браузере
- **Архив событий**: thumbnails, фильтрация по камере / дате / классу
- **WebSocket уведомления** о новых событиях в реальном времени
- **Pre-buffer**: запись захватывает несколько секунд ДО события
