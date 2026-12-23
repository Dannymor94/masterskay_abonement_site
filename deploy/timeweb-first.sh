#!/usr/bin/env bash
# First deployment only. Run on a trusted workstation with the existing timeweb SSH alias.
set -euo pipefail
cd "$(dirname "$0")/.."
domain="${1:-}"
endpoint="${2:-}"
[[ "$domain" == masterskaya.vnedrum.ru ]] || { echo 'Usage: bash deploy/timeweb-first.sh masterskaya.vnedrum.ru GAS_EXEC_URL'; exit 2; }
[[ "$endpoint" =~ ^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$ ]] || { echo 'Verified GAS /exec URL required'; exit 2; }
command -v bun >/dev/null
command -v node >/dev/null
ssh -o BatchMode=yes -o ConnectTimeout=8 -o StrictHostKeyChecking=yes timeweb 'test "$(id -u)" = 0 && systemctl is-active --quiet caddy'
curl --fail --silent --show-error --location --max-time 20 "$endpoint" | node -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{const j=JSON.parse(s);if(j.ok!==true||j.service!=="masterskaya-demand-survey")process.exit(1)})'
node --test tests/demand-survey-gas.test.mjs
bun install --frozen-lockfile
bun run lint
bun x tsx --test src/utils/studioLogic.test.ts
VITE_DEMAND_SURVEY_SCRIPT_URL="$endpoint" bun run build
test -s dist/index.html
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tar -C dist -czf "$tmp/dist.tgz" .
archive=$(ssh -o BatchMode=yes timeweb 'mktemp /tmp/masterskaya-dist.XXXXXXXX.tgz')
[[ "$archive" =~ ^/tmp/masterskaya-dist\.[A-Za-z0-9]+\.tgz$ ]] || exit 3
scp -q "$tmp/dist.tgz" "timeweb:$archive"
ssh -o BatchMode=yes timeweb bash -s -- "$archive" <<'REMOTE'
set -euo pipefail
archive="$1"
project=/opt/projects/masterskaya
site=/etc/caddy/sites/masterskaya.caddy
domain=masterskaya.vnedrum.ru
# A first installation must never replace an existing deployment.
[[ -f "$archive" && ! -L "$archive" && ! -e "$project" && ! -L "$project" && ! -e "$site" && ! -L "$site" ]] || { echo 'STOP: existing project/site or invalid archive'; exit 4; }
adapted=$(caddy adapt --config /etc/caddy/Caddyfile 2>/dev/null)
if grep -Fq "$domain" <<<"$adapted"; then echo 'STOP: domain already configured'; exit 4; fi
systemctl is-active --quiet caddy
caddy validate --config /etc/caddy/Caddyfile
neighbors=(vnedrum.ru ycab.vnedrum.ru zo.vnedrum.ru yoga.vnedrum.ru kizinka.vnedrum.ru sochi.vnedrum.ru amhh-stage.vnedrum.ru)
snapshot() {
  for d in "${neighbors[@]}"; do
    printf '%s ' "$d"
    curl -sS -o /dev/null -w '%{http_code}\n' --max-time 12 "https://$d/"
  done
}
before=$(snapshot)
[[ "$before" != *" 000"* ]] || { echo 'STOP: neighbor baseline unavailable'; exit 5; }
created_project=0
created_site=0
reloaded=0
rollback() {
  rc=$?
  trap - EXIT
  if (( created_site )); then
    rm -f -- "$site"
    if (( reloaded )); then
      caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy || echo 'URGENT: Caddy rollback reload failed' >&2
    fi
  fi
  # Preserve failed release for inspection; never recursively delete remote projects.
  rm -f -- "$archive"
  echo "Deployment stopped (rc=$rc); changes limited to new project/Caddy file." >&2
  exit "$rc"
}
trap rollback EXIT
mkdir -- "$project"
created_project=1
mkdir -- "$project/dist"
tar -xzf "$archive" -C "$project/dist" --no-same-owner --no-same-permissions
find "$project/dist" -type d -exec chmod 755 {} +
find "$project/dist" -type f -exec chmod 644 {} +
test -s "$project/dist/index.html"
# No database, backend port or systemd unit is required.
( set -o noclobber; cat > "$site" <<'CADDY'
masterskaya.vnedrum.ru {
    encode gzip
    root * /opt/projects/masterskaya/dist
    try_files {path} {path}/index.html {path}.html /index.html
    file_server
}
CADDY
)
created_site=1
caddy validate --config /etc/caddy/Caddyfile
reloaded=1
systemctl reload caddy
ok=0
for i in {1..18}; do
  if curl --fail --silent --show-error --max-time 8 "https://$domain/" -o /dev/null; then ok=1; break; fi
  sleep 5
done
[[ "$ok" == 1 ]]
after=$(snapshot)
[[ "$before" == "$after" ]] || { echo 'STOP: neighbor status changed'; exit 6; }
trap - EXIT
rm -f -- "$archive"
echo "DEPLOY_PASS https://$domain/"
REMOTE
