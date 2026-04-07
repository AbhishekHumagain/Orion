#!/bin/sh
set -e

# Railway injects PORT at runtime. Default to 80 for local docker-compose.
PORT="${PORT:-80}"
API_BACKEND_URL="${API_BACKEND_URL:-http://host.docker.internal:7047}"

echo "Starting Orion frontend on port ${PORT}"
echo "API backend: ${API_BACKEND_URL}"

# Substitute plain text placeholders in the nginx config.
# Using __PLACEHOLDER__ syntax avoids any conflict with nginx's own $variables.
sed -e "s|__PORT__|${PORT}|g" \
    -e "s|__API_BACKEND_URL__|${API_BACKEND_URL}|g" \
    /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g "daemon off;"
