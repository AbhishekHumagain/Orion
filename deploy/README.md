# Orion frontend CI/CD — manual setup

Prepared for AbhishekHumagain/Orion using the repository files and VPS output
provided on November 6, 2026. Repository CI/CD files are prepared on `setup/cicd`; VPS setup remains manual.

## What this deployment preserves

- Project `orion`, service `frontend`, container `orion-frontend`.
- Existing `/docker/orion/docker-compose.yml` and `.env`.
- Networks `orion_default` and `vital30_edge`.
- Published port `3000:80` and `API_BACKEND_URL=http://static-api:5200`.
- Read-only mount `/docker/orion/default.conf.template` and the existing health check.
- Static API, databases, Keycloak, PlantUML and other services.

The service name passed to Compose is **frontend**, not the container name.
The script never runs `down`, prunes images or volumes, removes orphans, or runs a
whole-stack `up`. It never uploads the repository's Compose or nginx files to the VPS.

## 1. Back up the VPS configuration

Run on the VPS:

```bash
cd /docker/orion
umask 077
backup_dir="/docker/orion/config-backup-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$backup_dir"
cp docker-compose.yml .env default.conf.template "$backup_dir/"
command -v bash curl flock python3
docker compose version
```

All four tools must be present. Stop and share errors if any are missing.
Avoid editing `.env`, the nginx template, or the Compose file during a deployment.

## 2. Install the two VPS files

Copy `deploy/deploy-orion.sh` to `/docker/orion/deploy-orion.sh` and
`deploy/compose.orion-deploy.yml` to `/docker/orion/compose.orion-deploy.yml`.
Use your existing SSH host, port and user from Static. For example, from the folder
of your Orion checkout on your Mac (replace YOUR_VPS_IP with the actual address):

```bash
scp -P 22 deploy/deploy-orion.sh deploy/compose.orion-deploy.yml root@YOUR_VPS_IP:/docker/orion/
```

Then on the VPS:

```bash
chmod 700 /docker/orion/deploy-orion.sh
chmod 600 /docker/orion/compose.orion-deploy.yml
bash /docker/orion/deploy-orion.sh --check
```

Expected: `Preflight passed. No container was recreated or image pulled.`
The check creates protected local configuration snapshots. If it reports a mismatch,
stop: the saved Compose/.env settings differ from the running container. Reconcile
that difference before deployment. Do not bypass this check.

## 3. Configure Orion's GitHub repository variables

Open https://github.com/AbhishekHumagain/Orion/settings/variables/actions and add
these **repository variables**. These are public frontend settings, not credentials.

| Variable | Value |
| --- | --- |
| `VITE_APP_NAME` | Match `/docker/orion/.env` |
| `VITE_APP_ENV` | Match `/docker/orion/.env` |
| `VITE_API_TIMEOUT` | Match `/docker/orion/.env` (usually `10000`) |
| `VITE_API_BASE_URL` | Match `/docker/orion/.env` exactly |
| `ORION_BUILD_CONFIGURED` | `true`, after checking all four settings |
| `ORION_DEPLOY_ENABLED` | `false` initially |

Read the four VITE values privately on the VPS; do not post secret values in chat:

```bash
cd /docker/orion
grep -E '^VITE_(APP_NAME|APP_ENV|API_TIMEOUT|API_BASE_URL)=' .env
```

Copy each value without the surrounding dotenv quotes, if any. If `.env` uses
variable references, enter the final resolved value in GitHub. If `VITE_API_BASE_URL`
is deliberately empty, GitHub may not allow saving an empty variable: leave it
unset; the workflow passes an explicit empty build argument. The separate
`ORION_BUILD_CONFIGURED=true` acknowledges that this was checked.

Do not choose a different API route while introducing CI/CD. A full URL such as
`https://api.abhishekhumagain.com.np` makes browsers call that origin; an empty
value uses Orion's own nginx `/api` proxy. Both are supported by this workflow.
`API_BACKEND_URL` stays only on the VPS and is not a Vite build variable.

## 4. Configure the SSH secrets

Open https://github.com/AbhishekHumagain/Orion/settings/secrets/actions and create:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | The VPS IP or DNS hostname, no URL prefix |
| `VPS_USER` | Same Docker-capable SSH user as Static; your session uses `root` |
| `VPS_PORT` | Existing SSH port, commonly `22` |
| `VPS_SSH_KEY` | The existing deployment private key authorized for that VPS user |
| `VPS_KNOWN_HOSTS` | Verified OpenSSH known_hosts entry for that exact host/port |

Reuse your own saved Static secret values, if appropriate. GitHub does not let you
read existing secret values back from the UI. Do not print private keys or tokens
into shared logs. An encrypted SSH key needs a separate agent/passphrase setup;
this workflow expects the existing noninteractive deployment key.

If you do not already have a verified known_hosts entry, collect a candidate on
your Mac using the actual host and port:

```bash
ssh-keyscan -t ed25519 -p 22 YOUR_VPS_IP > orion_known_hosts
ssh-keygen -lf orion_known_hosts
```

Compare its fingerprint with the server's host-key fingerprint displayed through
Hostinger's trusted console:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Only after they match, paste the **contents of orion_known_hosts**, not just the
fingerprint, into `VPS_KNOWN_HOSTS`. Use the actual SSH port in both the collection
command and the workflow secret. Never turn off host-key checking to fix an error.

## 5. Add the workflow to the repository

The local checkout already includes `.github/workflows/deploy.yml`, the VPS files
in `deploy/`, and `.env*` in `.dockerignore`. Review and commit these files on your
current branch, then merge to `main` using your normal process. When merging,
keep this SSH workflow as the only deployment workflow. The old remote
`Build & deploy` workflow used Hostinger's deployment action; replace it rather
than adding a second workflow. A merge conflict at `.github/workflows/deploy.yml`
should retain the new SSH workflow after review.

Do not commit VPS `.env` files, SSH keys, registry tokens, or the protected
`.orion-deploy` directory. No production Compose or nginx replacement is needed.
Keep the repository Dockerfile and entrypoint behavior as inspected for this rollout.

The deploy job uses the existing GitHub `production` environment, so its SSH
secrets can be stored there or at repository scope. Build settings in step 3
should be repository variables.

The workflow triggers on `push` to `main` only. There is no pull-request, schedule,
other-branch, or manual-dispatch trigger. Builds run `npm run build` through the
Dockerfile, which includes TypeScript checking. The image targets `linux/amd64`,
matching your x86_64 VPS. Publishing uses the workflow's automatic `GITHUB_TOKEN`.

Open https://github.com/AbhishekHumagain/Orion/actions and inspect the first run.
**Build should pass and Deploy should be skipped**, because deployment is disabled.
The build summary prints a reference like:

```text
ghcr.io/abhishekhumagain/orion-frontend@sha256:<64 hex digits>
```

Copy the actual full reference. That digest, rather than a mutable `latest` tag,
is used for deployment. If package publication gets 403, inspect the package's
Manage Actions access and grant this repository access to publish. If repository
policy blocks `packages: write`, resolve that policy before continuing.

## 6. Verify GHCR access on the VPS

Use the same VPS user as the deployment script. Static may already have configured
the correct GHCR login for this user. Test it by pulling the exact digest from the
build summary:

```bash
docker pull ghcr.io/abhishekhumagain/orion-frontend@sha256:PASTE_ACTUAL_DIGEST_HERE
```

Replace the placeholder; do not run it literally. Pulling does not replace a container.

If access is denied, confirm the token's owner can read this private package. For
an external VPS, use a personal access token (classic) with `read:packages`. Reuse
the existing valid Static login if it has access. Otherwise, enter it privately:

```bash
read -rsp 'GHCR read token: ' orion_ghcr_token
printf '\n'
printf '%s' "$orion_ghcr_token" | docker login ghcr.io \
  --username AbhishekHumagain --password-stdin
unset orion_ghcr_token
```

Do not put this token in the workflow: publishing uses `GITHUB_TOKEN`. Leave the
GHCR package private if that is your intended visibility; check package visibility
and repository linkage separately from repository visibility.

## 7. Perform the first deployment manually

On the VPS, substitute the exact digest reference from the build summary:

```bash
bash /docker/orion/deploy-orion.sh \
  ghcr.io/abhishekhumagain/orion-frontend@sha256:PASTE_ACTUAL_DIGEST_HERE
```

The script locks Orion deployments, verifies the old frontend, snapshots Compose
and `.env`, checks configuration drift, saves a local rollback tag for the exact
running image ID, pulls the candidate, and recreates **only frontend**. It waits
for Docker health and then verifies the running image and HTTP 200 on port 3000.
It does not delete your Docker Hub image or overwrite the mounted nginx template.

If recreation or verification fails, it recreates frontend from the saved local
image and the same configuration snapshot, verifies recovery, and returns failure.
Rollback itself can also fail; that is reported separately with the saved directory.

Verify after success:

```bash
docker inspect orion-frontend --format 'Image={{.Config.Image}} Health={{.State.Health.Status}}'
docker inspect orion-frontend --format '{{range $name, $network := .NetworkSettings.Networks}}{{$name}} {{end}}'
curl --max-time 10 -sS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3000/
docker ps --format 'table {{.Names}}\t{{.Status}}'
```

Expect the GHCR digest, healthy status, both existing networks, and HTTP 200.
Open the actual public Orion site and verify login, an authenticated API request,
and a page using application data. The automated health check verifies frontend
serving; it does not prove login, browser JavaScript, API connectivity, or public
TLS routing. Your Mac's `127.0.0.1:3000` is separate from the VPS's loopback address.

## 8. Enable deployment on future main pushes

After the manual test passes, change repository variable `ORION_DEPLOY_ENABLED`
to `true`. This alone does not deploy anything. The next push to `main` will build,
publish and deploy. You can test deliberately with an empty commit on main after
confirming your working tree and normal branch rules:

```bash
git switch main
git pull --ff-only origin main
git commit --allow-empty -m "ci: verify Orion production deployment"
git push origin main
```

The workflow serializes runs without canceling active deployments. It skips a
deployment if its commit is no longer main's head when the deploy job starts.

## Manual rollback and later maintenance

Restore the image and configuration snapshot from immediately before the most
recent deployment attempt:

```bash
bash /docker/orion/deploy-orion.sh --rollback
```

First set `ORION_DEPLOY_ENABLED=false` if you want to hold that version while
fixing main. Otherwise a later main push will deploy normally. Manual rollback
does not rebuild, pull, or reset Git history. It restores the saved runtime
configuration snapshot; do not use it to undo unrelated infrastructure changes.

Protected records are in `/docker/orion/.orion-deploy/`:

- `current-image`: most recently verified image reference.
- `previous-run`: location of the most recent rollback snapshot.
- Each deployment snapshot retains configuration and the rollback image tag.

Because the base Compose image is intentionally unchanged, **use the deployment
script for routine releases**. A plain `docker compose up` or Hostinger Deploy
button could select the old Docker Hub image. Do not use those for routine updates.
Keep rollback image tags and snapshots until you intentionally retire them.

A single container is replaced, so a brief frontend interruption is possible.
Automatic rollback requires the VPS and Docker to remain available. A power loss,
Docker outage, forced kill or disk failure can prevent it; use the saved snapshot
and `--rollback` once the server is available.

## Validation

`npm run build` passed (TypeScript and the production Vite build).
The deployment script, workflow YAML and embedded Bash commands were checked
locally. The override was validated with Docker Compose. Isolated simulations
cover deployment success, check-only mode, lock failure, pull failure, configuration
drift, health verification failure, automatic rollback, and manual rollback.
Live SSH/GHCR access and a VPS deployment still require the steps above.

## References

- Docker Compose service selection, `--no-deps`, `--no-build`, and pull policy:
  https://docs.docker.com/reference/cli/docker/compose/up/
- GHCR publishing and private package authentication:
  https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry
- Workflow concurrency:
  https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- Vite build-time environment variables:
  https://vite.dev/guide/env-and-mode
