FROM python:3.10-slim

# System deps for OpenCV and TensorFlow
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first (better Docker layer caching)
COPY ml/requirements.txt ml/requirements.txt
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r ml/requirements.txt && \
    pip install --no-cache-dir -r backend/requirements.txt

# Copy application code
COPY ml/ ml/
COPY backend/ backend/
COPY 64x3-CNN.model/ 64x3-CNN.model/

# Cloud Run sets PORT env var
ENV PORT=8080
ENV MODEL_PATH=./64x3-CNN.model
ENV DATABASE_URL=sqlite:///./dr_detection.db

EXPOSE 8080

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port $PORT"]
