FROM python:3.13-slim
WORKDIR /app
COPY backend/requirements.txt backend/requirements.lock ./
RUN pip install --no-cache-dir -r requirements.lock
COPY backend/app /app/app
COPY migrations /app/migrations
COPY tests /app/tests
RUN useradd --uid 10001 --create-home oficina
USER oficina
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/app
EXPOSE 8000
