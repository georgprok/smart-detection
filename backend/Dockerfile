FROM python:3.11-slim

WORKDIR /app

# Системные зависимости для opencv-headless и ultralytics
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgl1 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Зависимости устанавливаем отдельным слоем — кэшируется пока requirements.txt не изменится
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копируем исходники
COPY . .

# Папки для записей и БД создаём заранее (volume перекроет)
RUN mkdir -p records data

EXPOSE 8000

CMD ["python", "main.py"]
