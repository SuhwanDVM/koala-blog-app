# ── Stage 1: Build React frontend ──────────────────────────
FROM node:22-slim AS frontend-builder

WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --prefer-offline

COPY frontend/ .
RUN npm run build

# ── Stage 2: Python backend ─────────────────────────────────
FROM python:3.12-slim

# System deps for lxml/bs4
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libxml2-dev libxslt1-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps first (cached layer)
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY backend/ .

# Copy React build → serve as static files
COPY --from=frontend-builder /build/frontend/dist ./static

# data/ is mounted as Railway Volume — create as empty dir
RUN mkdir -p data

EXPOSE 8000

# Use PORT env var from Railway
CMD ["sh", "-c", "python main.py"]
