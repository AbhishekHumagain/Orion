# ══════════════════════════════════════════════════════════════════════════════
#  Orion Frontend — Multi-stage Dockerfile
#  Stage 1 (builder)    : Node 20 — installs deps and runs vite build
#  Stage 2 (production) : nginx alpine — serves the static bundle
# ══════════════════════════════════════════════════════════════════════════════

# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --frozen-lockfile

COPY . .

# Build-time variables (baked into the JS bundle by Vite).
# Pass via docker-compose build.args or Railway build variables.
ARG VITE_APP_NAME=Orion
ARG VITE_APP_ENV=production
ARG VITE_API_TIMEOUT=10000
ARG VITE_API_BASE_URL

ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_APP_ENV=$VITE_APP_ENV
ENV VITE_API_TIMEOUT=$VITE_API_TIMEOUT
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ─── Stage 2: Production (nginx) ──────────────────────────────────────────────
FROM nginx:1.25-alpine AS production

# Remove the default nginx vhost
RUN rm /etc/nginx/conf.d/default.conf

# Copy nginx config as a template (placeholders replaced at container start)
COPY nginx.conf /etc/nginx/conf.d/default.conf.template

# Copy the Vite build output
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy and register our custom entrypoint script
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Runtime defaults — all overridable via environment variables.
# PORT         : Railway (and other PaaS) override this automatically.
# API_BACKEND_URL : where nginx proxies /api and /api-bo requests.
ENV PORT=80
ENV API_BACKEND_URL=http://host.docker.internal:7047

EXPOSE 80

CMD ["/docker-entrypoint.sh"]
