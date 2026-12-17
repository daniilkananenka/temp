#!/usr/bin/env bash
# Поднимает локальный Superset 6.1 (один контейнер, метаданные в SQLite) с демо-дашбордом.
# Повторный запуск безопасен: контейнер пересоздаётся, дашборд пересобирается.
set -euo pipefail
cd "$(dirname "$0")"

IMAGE=apache/superset:6.1.0
NAME=amina-superset

[ -f data/amina_demo.db ] || python3 make_data.py

docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" -p 8088:8088 \
  -e SUPERSET_CONFIG_PATH=/app/demo/superset_config.py \
  -e SERVER_WORKER_AMOUNT=2 \
  -v "$PWD":/app/demo:ro \
  -v amina-superset-home:/app/superset_home \
  "$IMAGE" >/dev/null

echo "Миграции и админ (admin / admin)…"
docker exec "$NAME" superset db upgrade >/dev/null 2>&1
docker exec "$NAME" superset fab create-admin --username admin --password admin \
  --firstname Amina --lastname Admin --email admin@example.com >/dev/null 2>&1 || true
docker exec "$NAME" superset init >/dev/null 2>&1
docker exec -u root "$NAME" python /app/demo/build_ru.py   # русский интерфейс (в образе только .po)
docker restart "$NAME" >/dev/null                          # перевод читается при старте

echo -n "Ждём Superset"
until curl -sf http://localhost:8088/health >/dev/null; do echo -n .; sleep 2; done; echo

python3 bootstrap.py
