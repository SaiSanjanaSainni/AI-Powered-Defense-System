FROM python:3.11-slim

WORKDIR /app

# System dependencies for OpenCV and psycopg2
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    gcc \
    python3-dev \
    libpq-dev \
    libportaudio2 \
    alsa-utils \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ai_module/requirements.txt ./ai-requirements.txt
RUN pip install --no-cache-dir -r ai-requirements.txt

COPY . .

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
