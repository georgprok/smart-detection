# SMART_DETECTION

Система видеонаблюдения с детекцией объектов. Записывает только когда в кадре появился нужный объект (человек, машина, животное). Веб-интерфейс для просмотра записей и настройки зон отслеживания.

---

## Быстрый старт

### Без Docker (dev)

```bash
# Backend
cd backend
pip install -r requirements.txt
python main.py
# http://localhost:8000

# Frontend
cd frontend
npm install
npm run dev
# http://localhost:5173
```

### Docker

```bash
# Положить файл модели рядом:
cp /path/to/yolo26s.pt backend/yolo26s.pt

docker compose up --build
# http://localhost:5173
```

---

## Настройка камер

1. Открыть **Камеры** → **Добавить камеру**
2. Указать источник: RTSP-ссылку (`rtsp://user:pass@192.168.1.100/stream`) или `0` для USB-вебкамеры
3. Нажать **Проверить** — система покажет снимок с камеры
4. Выбрать классы объектов для отслеживания (person, car, dog...)
5. Нажать **Добавить**, потом **▶** (запустить)

### Зоны отслеживания (ROI)

Открыть камеру → нарисовать прямоугольники поверх превью. Детекции вне зон игнорируются. Без зон — отслеживается весь кадр.

---

## Параметры в config.yaml

```yaml
model: "yolo26s.pt"       # файл модели
output_dir: "records"     # куда сохранять mp4
db_path: "app.db"         # база данных
host: "0.0.0.0"
port: 8000

cameras:
  - id: cam1
    name: "Вход"
    source: "rtsp://admin:pass@192.168.1.100/stream"
    enabled: true
    target_classes: ["person"]
    min_confidence: 0.35
    prebuffer_seconds: 3       # секунд ДО события в записи
    record_seconds_after: 10   # секунд ПОСЛЕ события
```

Камеры из `config.yaml` запускаются автоматически при старте сервера. Камеры, добавленные через веб-интерфейс, сохраняются в БД.

---

## Записи и архив

- Видео сохраняются в `backend/records/` (или volume `records_data` при Docker)
- В разделе **Архив событий** — фильтрация по камере, дате, классу объекта
- Каждое событие: превью-кадр + mp4 с pre-buffer

---

## Требования

- Python 3.10+, Node.js 18+
- Файл модели `yolo26s.pt` в папке `backend/`
- NVIDIA GPU опционально (ускоряет детекцию в 5–10×)
