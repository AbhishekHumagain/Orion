#!/bin/sh
set -e

PORT="${PORT:-80}"
API_BACKEND_URL="${API_BACKEND_URL:-http://localhost:7047}"
# Docker's embedded DNS; resolves container names on the same network.
NGINX_RESOLVER="${NGINX_RESOLVER:-127.0.0.11}"

echo "[orion] port         : ${PORT}"
echo "[orion] api backend  : ${API_BACKEND_URL}"
echo "[orion] dns resolver : ${NGINX_RESOLVER}"

sed -e "s|__PORT__|${PORT}|g" \
    -e "s|__API_BACKEND_URL__|${API_BACKEND_URL}|g" \
    -e "s|__NGINX_RESOLVER__|${NGINX_RESOLVER}|g" \
    /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

echo "[orion] nginx config written, starting nginx..."
exec nginx -g "daemon off;"
