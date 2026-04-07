# ══════════════════════════════════════════════════════════════════════════════
#  Orion Frontend — Multi-stage Dockerfile
# ══════════════════════════════════════════════════════════════════════════════

# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --frozen-lockfile

COPY . .

ARG VITE_APP_NAME=Orion
ARG VITE_APP_ENV=production
ARG VITE_API_TIMEOUT=10000
ARG VITE_API_BASE_URL

ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_APP_ENV=$VITE_APP_ENV
ENV VITE_API_TIMEOUT=$VITE_API_TIMEOUT
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ─── Stage 2: nginx ───────────────────────────────────────────────────────────
FROM nginx:1.25-alpine AS production

# Remove default nginx vhost
RUN rm /etc/nginx/conf.d/default.conf

# Copy nginx config as a template (placeholders are filled by our start script)
COPY nginx.conf /etc/nginx/conf.d/default.conf.template

# Copy the built React app
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our start script under a unique name so it does NOT overwrite
# nginx's own /docker-entrypoint.sh (which would break the entrypoint chain)
COPY docker-entrypoint.sh /orion-start.sh
RUN chmod +x /orion-start.sh

# Runtime defaults
ENV PORT=80
ENV API_BACKEND_URL=http://localhost:7047

EXPOSE 80

# Override nginx's CMD (not ENTRYPOINT) — our script ends with exec nginx
ENTRYPOINT ["/orion-start.sh"]
