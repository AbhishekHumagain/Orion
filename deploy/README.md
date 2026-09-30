# Deploying Orion to the Hostinger VPS

Every push to `main` builds a Docker image on GitHub's runners, pushes it to the
GitHub Container Registry (GHCR), then asks Hostinger to deploy it. The VPS only
pulls the finished image, so deploys don't compete with the app for CPU or RAM,
and the project is visible in **hPanel → VPS → Docker Manager**.

```
push to main ─► GitHub Actions ─► build image ─► GHCR
                                                  │
              hostinger/deploy-on-vps@v2 ─────────┤ (Hostinger API)
                        ▼                         │
      VPS Docker Manager reads deploy/docker-compose.prod.yml
                        ▼                         │
      Caddy (HTTPS) ──► orion-frontend (nginx) ◄──┘ pulls image
                             └─ /api, /api-bo ──► Static API
```

The browser only ever talks to your domain. nginx inside the Orion container
forwards `/api` and `/api-bo` to the backend, so there's no CORS setup and no API
URL baked into the JavaScript bundle.

---

## 1. GitHub secrets and variables

Repo → **Settings → Secrets and variables → Actions**.

**Secret** (Secrets tab):

| Name | Value |
|---|---|
| `HOSTINGER_API_KEY` | hPanel → [API settings](https://hpanel.hostinger.com/profile/api) → generate a key |

**Variables** (Variables tab — these aren't secret):

| Name | Value |
|---|---|
| `HOSTINGER_VM_ID` | Numbers from your VPS hostname `srv123456.hstgr.cloud` → `123456`, or from the hPanel URL `/vps/123456/overview` |
| `ORION_DOMAIN` | Domain Caddy serves, e.g. `orion.example.com` |
| `ACME_EMAIL` | Address Let's Encrypt uses for expiry warnings |
| `API_BACKEND_URL` | Where nginx forwards `/api`, e.g. `http://static-api:5200` |

`GITHUB_TOKEN` is provided automatically for pushing to GHCR — nothing to set up.

## 2. Deploy key (this repo is private)

Hostinger's Docker Manager reads `deploy/docker-compose.prod.yml` from the repo,
so the VPS needs read access.

```bash
# On the VPS
ssh-keygen -t ed25519 -C "hostinger-orion" -f ~/.ssh/id_ed25519 -N ""   # skip if one exists
cat ~/.ssh/id_ed25519.pub
```

Add that public key at
`https://github.com/AbhishekHumagain/Orion/settings/keys` → **Add deploy key**
(read-only is enough). Hostinger's own guide:
<https://www.hostinger.com/support/how-to-deploy-from-private-github-repository-on-hostinger-docker-manager/>

## 3. Let the VPS pull from GHCR (once)

The image package is private, so the VPS logs in once and remembers it.

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic)**,
   with only the **`read:packages`** scope.
2. On the VPS, as the same user Docker Manager runs as (usually `root`):

```bash
echo 'PASTE_TOKEN' | docker login ghcr.io -u AbhishekHumagain --password-stdin
```

Stored in `~/.docker/config.json`, so later deploys just work. If you'd rather
skip this, make the `orion` package public at
`https://github.com/users/AbhishekHumagain/packages/container/orion/settings`.

## 4. Domain and firewall

- Point the **A record** for `ORION_DOMAIN` at the VPS IP, or Caddy can't get a
  certificate.
- Allow HTTPS in (skip if `ufw` isn't on):

```bash
ufw allow 80/tcp && ufw allow 443/tcp
```

## 5. Deploy

Push to `main`, or **Actions → Build & deploy → Run workflow**.

The run builds and pushes the image, calls Hostinger's API, then polls
`https://ORION_DOMAIN/` until it returns 200, so a broken deploy fails red.

Watch it:
- **Actions tab** — build and deploy logs
- **hPanel → VPS → Docker Manager → `orion`** — container status and logs on the VPS

---

## Testing it before pointing a domain at it

You don't have to wait for DNS to check the pipeline:

1. **Just the image** — run the workflow and confirm the package appears under
   your GitHub packages. `docker run --rm -p 8080:80 ghcr.io/abhishekhumagain/orion:latest`
   locally serves the app at `http://localhost:8080`.
2. **Deploy without HTTPS** — set `ORION_DOMAIN` to the VPS hostname
   (`srv123456.hstgr.cloud`). Caddy issues a certificate for it, since that name
   already resolves to the VPS.
3. **On the VPS** — `docker ps`, then
   `docker logs orion-frontend` and `docker logs orion-caddy`.

## Connecting the Static API

`API_BACKEND_URL` decides where `/api` goes:

- **API in this stack** (add it to `docker-compose.prod.yml` on the `orion` network):
  `http://static-api:5200`
- **API from its own compose file**: attach its container to the shared network:
  ```yaml
  networks:
    orion:
      external: true
  ```
- **API on the VPS but not in Docker**: `http://172.17.0.1:5200`

Only Caddy publishes ports (80/443). Keep the API unpublished so it's reachable
from the Orion container but not from the internet.

## Rolling back

Images are tagged with the commit, so any earlier build can be restored — re-run
an older successful workflow run from the Actions tab ("Re-run jobs"), or on the
VPS:

```bash
cd /path/to/project      # Docker Manager shows the project directory
ORION_IMAGE=ghcr.io/abhishekhumagain/orion:sha-<commit> \
  docker compose -f docker-compose.prod.yml up -d
```

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Deploy step returns 401 | `HOSTINGER_API_KEY` is wrong or expired — generate a new one in hPanel. |
| Deploy step returns 404 | `HOSTINGER_VM_ID` doesn't match a VM on your account. |
| Deploy step returns 422 | Hostinger couldn't read or parse the compose file — usually the missing deploy key from step 2. |
| VPS can't pull the image | The `docker login ghcr.io` from step 3 wasn't done as the user Docker Manager runs as, or the token lacks `read:packages`. |
| No certificate / HTTPS warning | DNS isn't pointing at the VPS yet, or ports 80/443 are blocked. `docker logs orion-caddy` shows the ACME failure. |
| App loads but API calls 502 | `API_BACKEND_URL` is wrong or the backend is down. `docker logs orion-frontend` shows the upstream error. |
| Build fails at `npm run build` | A TypeScript error. `npm run build` locally reproduces it — nothing is deployed when this happens. |
