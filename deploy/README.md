# Deploying Orion to the Hostinger VPS

Every push to `main` builds a Docker image on GitHub's runners, pushes it to the
GitHub Container Registry (GHCR), and tells the VPS to pull and restart. The VPS
never builds anything, so deploys don't compete with the app for CPU or RAM.

```
push to main ─► GitHub Actions ─► build image ─► GHCR
                                                  │
                                      ssh ────────┘
                                       ▼
                 VPS: docker compose pull && up -d
                 Caddy (HTTPS) ──► orion-frontend (nginx)
                                        └─ /api, /api-bo ──► Static API
```

The browser only ever talks to your domain. nginx inside the Orion container
forwards `/api` and `/api-bo` to the backend, so there is no CORS setup and no
API URL baked into the JavaScript bundle.

---

## 1. One-time VPS setup

SSH in as a user that can run `docker` (`ssh root@YOUR_VPS_IP`).

```bash
# Docker, if the VPS doesn't have it yet
curl -fsSL https://get.docker.com | sh

# Where the stack lives (must match the VPS_APP_DIR secret, default /opt/orion)
mkdir -p /opt/orion && cd /opt/orion

# Settings — the deploy never overwrites this file
curl -fsSLO https://raw.githubusercontent.com/AbhishekHumagain/Orion/main/deploy/.env.example
cp .env.example .env && nano .env        # set ORION_DOMAIN, ACME_EMAIL, API_BACKEND_URL

# Let HTTPS through the firewall (skip if ufw isn't enabled)
ufw allow 80/tcp && ufw allow 443/tcp
```

Point your domain's **A record** at the VPS IP before the first deploy, or Caddy
can't get a certificate.

## 2. Deploy key for the VPS

The VPS pulls from GHCR, so it needs its own read-only token.

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic)**
2. Generate a token with only the **`read:packages`** scope.
3. Save it as the `GHCR_TOKEN` secret below. The workflow logs the VPS in on every deploy.

## 3. SSH key for GitHub Actions

On your own machine:

```bash
ssh-keygen -t ed25519 -C "github-actions-orion" -f ~/.ssh/orion_deploy -N ""
ssh-copy-id -i ~/.ssh/orion_deploy.pub USER@YOUR_VPS_IP
cat ~/.ssh/orion_deploy          # the private key → VPS_SSH_KEY secret
```

Keep the private key out of the repo; it belongs only in GitHub secrets.

## 4. Repository secrets

GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Required | What it is |
|---|---|---|
| `VPS_HOST` | yes | VPS IP address or hostname |
| `VPS_USER` | yes | SSH user (e.g. `root`) |
| `VPS_SSH_KEY` | yes | Private key from step 3, whole file including the BEGIN/END lines |
| `GHCR_USER` | yes | Your GitHub username |
| `GHCR_TOKEN` | yes | `read:packages` token from step 2 |
| `VPS_PORT` | no | SSH port, if not 22 |
| `VPS_APP_DIR` | no | Stack directory, if not `/opt/orion` |

## 5. First deploy

Push to `main`, or run the workflow by hand: **Actions → Build & deploy → Run workflow**.

The workflow builds and pushes the image, copies `docker-compose.prod.yml` and
`Caddyfile` to the VPS, pulls the new image, restarts, and then checks the site
responds before finishing green.

Watch it arrive:

```bash
cd /opt/orion
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f orion-frontend caddy
```

---

## Connecting the Static API

`API_BACKEND_URL` in `/opt/orion/.env` decides where `/api` goes.

- **API in this stack** (add it to `docker-compose.prod.yml` on the `orion` network):
  `API_BACKEND_URL=http://static-api:5200`
- **API from its own compose file**: attach its container to the shared network
  and keep the name-based URL:
  ```yaml
  networks:
    orion:
      external: true
  ```
- **API elsewhere on the VPS (not in Docker)**: `API_BACKEND_URL=http://172.17.0.1:5200`

Only Caddy publishes ports (80/443). Keep the API unpublished so it is reachable
from the Orion container but not from the internet.

## Rolling back

Images are tagged with the commit, so any earlier build can be restored:

```bash
cd /opt/orion
ORION_IMAGE=ghcr.io/abhishekhumagain/orion:sha-<commit> \
  docker compose -f docker-compose.prod.yml up -d
```

Re-running the workflow on `main` puts the newest build back.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Deploy fails at `docker login` | `GHCR_TOKEN` expired or lacks `read:packages`. Generate a new token. |
| Browser shows the app but API calls 502 | `API_BACKEND_URL` is wrong or the backend is down. `docker compose logs orion-frontend` shows the upstream error. |
| No certificate / HTTPS warning | DNS A record isn't pointing at the VPS yet, or ports 80/443 are blocked. `docker compose logs caddy` shows the ACME failure. |
| Build fails at `npm run build` | A TypeScript error. `npm run build` locally reproduces it — nothing is deployed when this happens. |
| Site unchanged after a green deploy | A cached page in your browser. Hard-refresh; filenames are content-hashed, so new builds always get new URLs. |
