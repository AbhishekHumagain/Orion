#!/bin/sh
set -e

PORT="${PORT:-80}"
API_BACKEND_URL="${API_BACKEND_URL:-http://localhost:7047}"

echo "[orion] port         : ${PORT}"
echo "[orion] api backend  : ${API_BACKEND_URL}"

sed -e "s|__PORT__|${PORT}|g" \
    -e "s|__API_BACKEND_URL__|${API_BACKEND_URL}|g" \
    /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

echo "[orion] nginx config written, starting nginx..."
exec nginx -g "daemon off;"
