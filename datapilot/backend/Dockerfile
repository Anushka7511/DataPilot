FROM python:3.11-slim

# System deps: build tools + curl (for healthcheck) + libgomp (for sklearn/lightgbm)
RUN apt-get update && apt-get install -y \
    build-essential \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies first (layer cache)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy all source
COPY . .

# Create all required data directories at build time
RUN mkdir -p \
    data/uploads \
    data/outputs/visualizations \
    data/workflows

EXPOSE 8000

# Use single worker so in-memory job state is shared across requests.
# If you switch to Redis-backed state, increase workers safely.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--log-level", "info"]
