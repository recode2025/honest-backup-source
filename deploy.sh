#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"

# Read only deployment coordinates. Never source a secrets file as shell code.
read_setting() {
  local key="$1"
  node --env-file-if-exists=.env -e 'process.stdout.write(process.env[process.argv[1]] || "")' "$key"
}
remote_user="$(read_setting DEPLOY_USER)"
remote_host="$(read_setting DEPLOY_HOST)"
remote_dir="$(read_setting DEPLOY_DIR)"

echo "Building the standalone release..."
npm exec --offline -- prisma generate
npm run build
test -f .next/release/server.js
echo "Runtime credentials and MEDIA_ROOT must be configured on the server."

read -r -p "Apply Prisma migrations to a remote database? (y/N) " migrate
if [[ "$migrate" =~ ^[Yy]$ ]]; then
  read -r -s -p "Remote DATABASE_URL (blank to use the configured URL): " db
  printf '\n'
  if [[ -n "$db" ]]; then
    DATABASE_URL="$db" npm exec --offline -- prisma migrate deploy
  else
    npm exec --offline -- prisma migrate deploy
  fi
  unset db
fi

read -r -p "Upload the release to the remote server? (y/N) " upload
if [[ ! "$upload" =~ ^[Yy]$ ]]; then exit 0; fi
if [[ -z "$remote_user" ]]; then read -r -p "Remote user (optional): " remote_user; fi
if [[ -z "$remote_host" ]]; then read -r -p "Remote host: " remote_host; fi
if [[ -z "$remote_dir" ]]; then read -r -p "Absolute deployment directory: " remote_dir; fi
if [[ ! "$remote_host" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ ||
      ! "$remote_user" =~ ^([a-zA-Z_][a-zA-Z0-9_-]*)?$ ||
      ! "$remote_dir" =~ ^(/[a-zA-Z0-9_][a-zA-Z0-9_.-]*)+/?$ ]]; then
  echo "Invalid deployment target." >&2
  exit 1
fi

target="$remote_host"
if [[ -n "$remote_user" ]]; then target="$remote_user@$remote_host"; fi
ssh "$target" "mkdir -p -- '$remote_dir'"
# Include hidden Next.js assets. Leave remote configuration and media untouched.
scp -r .next/release/. "$target:$remote_dir/"
read -r -p "Restart the remote PM2 application? (y/N) " restart
if [[ "$restart" =~ ^[Yy]$ ]]; then
  ssh "$target" "cd -- '$remote_dir' && pm2 startOrReload ecosystem.config.js --update-env"
fi
read -r -p "Upload the Nginx configuration for review? (y/N) " nginx
if [[ "$nginx" =~ ^[Yy]$ ]]; then
  scp nginx.conf "$target:$remote_dir/nginx.conf"
  echo "Check hostname, TLS certificates and nginx -t before enabling this configuration."
fi
