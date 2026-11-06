#!/usr/bin/env bash
# Install on the VPS as /docker/orion/deploy-orion.sh; run as the same user
# used for Static's Docker/GHCR deployment. Requires bash, flock, curl, Python 3, Docker.
set -Eeuo pipefail
umask 077
cd /docker/orion

state=/docker/orion/.orion-deploy
mkdir -p "$state"
chmod 700 "$state"
command -v flock >/dev/null
exec 9>"$state/deploy.lock"
flock -w 600 9 || { echo 'Another Orion deployment holds the lock.' >&2; exit 1; }

mode=${1:-}
armed=0
run=
previous=

# Every invocation uses explicit project/files/env; never run whole-stack up.
compose() {
  docker compose --project-name orion --project-directory /docker/orion \
    --env-file "$run/runtime.env" \
    -f "$run/docker-compose.yml" -f "$run/compose.orion-deploy.yml" "$@"
}

verify() {
  local expected=$1 actual code
  actual=$(docker inspect orion-frontend --format '{{.Image}}') || return 1
  [[ "$actual" == "$expected" ]] || return 1
  [[ $(docker inspect orion-frontend --format '{{.State.Running}}') == true ]] || return 1
  [[ $(docker inspect orion-frontend --format '{{if .State.Health}}{{.State.Health.Status}}{{end}}') == healthy ]] || return 1
  code=$(curl --noproxy '*' --max-time 10 -sS -o /dev/null -w '%{http_code}' \
    http://127.0.0.1:3000/) || return 1
  [[ "$code" == 200 ]]
}

restore() {
  export ORION_FRONTEND_IMAGE="$previous"
  compose up -d --no-deps --no-build --pull never --wait --wait-timeout 150 frontend || return 1
  local expected
  expected=$(docker image inspect "$previous" --format '{{.Id}}') || return 1
  verify "$expected" || return 1
  printf '%s\n' "$previous" > "$state/current-image.tmp" || return 1
  mv "$state/current-image.tmp" "$state/current-image" || return 1
}

finish() {
  local rc=$1
  trap - EXIT HUP INT TERM
  if (( armed )); then
    echo 'Deployment did not pass; restoring the previous image.' >&2
    if restore; then
      echo "Rollback passed. Restored $previous" >&2
    else
      echo "ROLLBACK FAILED. Saved configuration: $run" >&2
      echo 'Inspect orion-frontend before attempting another deployment.' >&2
    fi
    # A rollback must never turn a failed deployment into a successful CI run.
    rc=1
  fi
  exit "$rc"
}
trap 'finish $?' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

for tool in docker curl flock python3; do command -v "$tool" >/dev/null; done
docker compose version
[[ $(docker inspect orion-frontend --format '{{index .Config.Labels "com.docker.compose.project"}}') == orion ]]
[[ $(docker inspect orion-frontend --format '{{index .Config.Labels "com.docker.compose.service"}}') == frontend ]]

if [[ "$mode" == --rollback ]]; then
  run=$(cat "$state/previous-run")
  [[ "$run" == "$state"/run.* && -d "$run" ]]
  previous=$(cat "$run/rollback-image")
  echo "Restoring saved deployment from $run"
  restore
  echo 'Manual rollback passed.'
  exit 0
fi

if [[ "$mode" != --check && ! "$mode" =~ ^ghcr\.io/abhishekhumagain/orion-frontend@sha256:[0-9a-f]{64}$ ]]; then
  echo 'Usage: deploy-orion.sh --check | --rollback | ghcr.io/abhishekhumagain/orion-frontend@sha256:<64 hex digits>' >&2
  exit 2
fi

test -f docker-compose.yml
test -f .env
test -f compose.orion-deploy.yml
test -f default.conf.template
docker network inspect orion_default vital30_edge >/dev/null
old_id=$(docker inspect orion-frontend --format '{{.Image}}')
# Refuse to replace a deployment that is already failing its baseline checks.
verify "$old_id"

run=$(mktemp -d "$state/run.XXXXXXXX")
cp docker-compose.yml "$run/docker-compose.yml"
cp compose.orion-deploy.yml "$run/compose.orion-deploy.yml"
cp .env "$run/runtime.env"
# Absolute project-directory keeps the bind mount pointing at the ORIGINAL
# /docker/orion/default.conf.template. The file itself is never overwritten.
export ORION_FRONTEND_IMAGE="$old_id"
compose config --quiet
compose config --format json > "$run/resolved.json"
docker inspect orion-frontend > "$run/running.json"
# Refuse stale VPS configuration instead of applying unreviewed settings while
# changing the image. Compare only settings explicitly controlled by Compose.
python3 - "$run/resolved.json" "$run/running.json" <<'PY'
import json, sys
cfg = json.load(open(sys.argv[1]))
live = json.load(open(sys.argv[2]))[0]
svc = cfg['services']['frontend']
def require(ok, setting):
    if not ok:
        sys.exit('Preflight stopped: Compose differs from running container: ' + setting)
env = dict(item.split('=', 1) for item in live['Config']['Env'])
require(all(env.get(k) == str(v) for k, v in svc.get('environment', {}).items()), 'environment')
networks = {cfg['networks'][key]['name'] for key in svc.get('networks', {})}
require(networks == set(live['NetworkSettings']['Networks']), 'networks')
mounts = {(v['type'], v.get('source'), v['target'], bool(v.get('read_only', False)))
          for v in svc.get('volumes', [])}
actual_mounts = {(v['Type'], v['Source'], v['Destination'], not v['RW']) for v in live['Mounts']}
require(mounts == actual_mounts, 'mounts')
def host_ip(ip):
    return '*' if ip in ('', '0.0.0.0', None) else ip
ports = {(str(p['target']) + '/' + p.get('protocol', 'tcp'),
          str(p['published']), host_ip(p.get('host_ip'))) for p in svc.get('ports', [])}
actual_ports = {(target, p['HostPort'], host_ip(p.get('HostIp')))
                for target, bindings in live['HostConfig']['PortBindings'].items()
                for p in (bindings or [])}
require(ports == actual_ports, 'ports')
require(svc.get('restart', 'no') == live['HostConfig']['RestartPolicy']['Name'], 'restart policy')
PY

if [[ "$mode" == --check ]]; then
  echo 'Preflight passed. No container was recreated or image pulled.'
  exit 0
fi

previous="orion-frontend-rollback:$(date -u +%Y%m%dT%H%M%SZ)-$$"
docker image tag "$old_id" "$previous"
printf '%s\n' "$previous" > "$run/rollback-image"

# Pull and resolve the candidate before touching the running frontend.
docker pull "$mode"
expected_id=$(docker image inspect "$mode" --format '{{.Id}}')
export ORION_FRONTEND_IMAGE="$mode"
compose config --quiet
printf '%s\n' "$run" > "$state/previous-run.tmp"
mv "$state/previous-run.tmp" "$state/previous-run"

armed=1
compose up -d --no-deps --no-build --pull never --wait --wait-timeout 150 frontend
verify "$expected_id"
printf '%s\n' "$mode" > "$state/current-image.tmp"
mv "$state/current-image.tmp" "$state/current-image"
armed=0
echo "Deployment passed: $mode"
echo "Previous local image retained: $previous"
