# ══════════════════════════════════════════════════════════════════════════════
#  Orion Frontend — Multi-stage Dockerfile
#  Stage 1 (builder) : Node 20 — installs deps and runs `vite build`
#  Stage 2 (production): nginx alpine — serves the static bundle
# ══════════════════════════════════════════════════════════════════════════════

# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy manifests first so npm ci is cached when only source files change
COPY package*.json ./
RUN npm ci --frozen-lockfile

# Copy the rest of the source
COPY . .

# ── Build-time environment variables (baked into the JS bundle by Vite) ──────
# Pass these as --build-arg or via docker-compose build.args
ARG VITE_APP_NAME=Orion
ARG VITE_APP_ENV=production
ARG VITE_API_TIMEOUT=10000
# Leave VITE_API_BASE_URL empty so the browser sends relative /api/* paths,
# which nginx then proxies to the real backend at runtime.
ARG VITE_API_BASE_URL=""

ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_APP_ENV=$VITE_APP_ENV
ENV VITE_API_TIMEOUT=$VITE_API_TIMEOUT
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ─── Stage 2: Production (nginx) ──────────────────────────────────────────────
FROM nginx:1.25-alpine AS production

# Remove default nginx vhost
RUN rm /etc/nginx/conf.d/default.conf

# Copy nginx config template.
# The official nginx Docker image automatically runs envsubst on every file
# inside /etc/nginx/templates/ at container start, writing the result to
# /etc/nginx/conf.d/.  We use ${API_BACKEND_URL} for our runtime env var and
# $$variable for nginx's own variables (envsubst turns $$ → $).
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copy the Vite build output
COPY --from=builder /app/dist /usr/share/nginx/html

# Default port nginx listens on.
# Railway (and other PaaS) override this automatically via their PORT env var.
ENV PORT=80

# Default backend URL — override via docker-compose environment or -e flag.
# Use host.docker.internal to reach a backend running on the Docker host.
ENV API_BACKEND_URL=http://host.docker.internal:7047

# Used in nginx.conf template: envsubst replaces ${DOLLAR} with a literal "$"
# so that nginx variables like $host, $uri, $remote_addr are preserved correctly.
ENV DOLLAR='$'

EXPOSE ${PORT}

CMD ["nginx", "-g", "daemon off;"]
