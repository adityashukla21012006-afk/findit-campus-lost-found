# Use a lightweight official Python slim image to keep image size small.
FROM python:3.12-slim

# Prevent .pyc bytecode files and enable unbuffered stdout/stderr logs.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Set the working directory inside the container.
WORKDIR /app

# Copy only requirements first so Docker caches the pip layer across code edits.
COPY requirements.txt .

# Install Python dependencies without cache and create a non-root runtime user.
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --create-home --shell /bin/sh appuser

# Copy application source code and PostgreSQL reference migrations.
COPY app ./app
COPY migrations ./migrations

# Drop root privileges before running the web server.
USER appuser

# Document the internal port served by Uvicorn.
EXPOSE 8000

# Initialize database schema if needed, then start FastAPI under Uvicorn.
CMD ["sh", "-c", "python -m app.database.init_db && exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
