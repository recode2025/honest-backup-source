#!/usr/bin/env bash
set -euo pipefail
umask 077
dir=$(cd "$(dirname "$0")" && pwd)
env_file=${HONEST_ENV_FILE:-"$dir/.env"}
project=${HONEST_PROJECT:-honest-prod}

fail() { printf '%s\n' "$*" >&2; exit 1; }
compose() { docker compose --project-name "$project" --env-file "$env_file" -f "$dir/compose.yaml" "$@"; }
sql() { compose exec -T postgres psql -XAt -v ON_ERROR_STOP=1 -U honest -d honest_website -c "$1"; }
tool() { compose run --rm -T --no-deps dbtools "$@"; }
migrate() { tool ./node_modules/.bin/prisma migrate deploy; }
prepare() {
  compose --profile tools build app dbtools
  compose up -d --wait --wait-timeout 150 postgres
}
check() {
  compose exec -T app node --input-type=module < "$dir/../scripts/verify-apis.mjs"
  sql "SELECT '分类', count(*) FROM \"Category\"
       UNION ALL SELECT '产品', count(*) FROM \"Product\"
       UNION ALL SELECT '图片', count(*) FROM \"MediaAsset\"
       UNION ALL SELECT '管理员', count(*) FROM \"User\" WHERE role = 'ADMIN';"
}
start_app() {
  compose up -d --wait --wait-timeout 150 app
  check
}
backup() {
  local folder
  mkdir -p "$dir/backups"
  folder=$(mktemp -d "$dir/backups/$(date -u +%Y%m%d-%H%M%S)-XXXXXX")
  compose exec -T postgres pg_dump -U honest -d honest_website -Fc --no-owner --no-privileges \
    --exclude-table-data='"VerificationCode"' > "$folder/database.dump"
  compose exec -T postgres pg_restore --list < "$folder/database.dump" > /dev/null
  compose exec -T app tar -C /app/.local/uploads -czf - . > "$folder/uploads.tar.gz"
  tar -tzf "$folder/uploads.tar.gz" > /dev/null
  printf '备份已写入 %s\n' "$folder"
}

if [[ ${1:-} == init ]]; then
  domain=${2:-}
  port=${3:-3000}
  [[ $domain =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] || fail '请填写域名，不含协议、端口或路径'
  [[ $port =~ ^[1-9][0-9]{0,4}$ && $port -le 65535 ]] || fail '请填写有效的网站端口'
  [[ ! -e $env_file ]] || fail "已存在 $env_file，保留原配置"
  pg_key=$(openssl rand -hex 32)
  db_key=$(openssl rand -hex 24)
  jwt_key=$(openssl rand -hex 32)
  admin_key=$(openssl rand -hex 18)
  set -C
  cat > "$env_file" <<EOF
HONEST_DOMAIN=$domain
HONEST_PORT=$port
HONEST_PG_PASSWORD=$pg_key
HONEST_DB_PASSWORD=$db_key
HONEST_JWT_SECRET=$jwt_key
HONEST_ADMIN_USERNAME=admin
HONEST_ADMIN_PASSWORD=Hn9_$admin_key
EOF
  printf '已生成 %s，请单独妥善保存。\n' "$env_file"
  exit 0
fi

[[ -s $env_file ]] || fail '请先运行 bash deploy/site.sh init 你的域名'
case ${1:-} in
  install)
    prepare
    migrate
    if [[ $(sql "SELECT count(*) FROM \"User\" WHERE role = 'ADMIN'") == 0 ]]; then
      tool ./node_modules/.bin/ts-node --project prisma/tsconfig.json prisma/seed.ts
    else
      echo '已有管理员，跳过初始内容导入。'
    fi
    start_app
    ;;
  https)
    check
    compose --profile https up -d --no-deps caddy
    ;;
  backup) backup ;;
  restore)
    folder=${2:?请指定备份目录}
    [[ -s $folder/database.dump && -s $folder/uploads.tar.gz ]] || fail '请检查备份目录中的两个文件'
    tar -tzf "$folder/uploads.tar.gz" > /dev/null
    prepare
    [[ $(sql "SELECT count(*) FROM pg_tables WHERE schemaname='public'") == 0 ]] || fail '目标数据库已有表，已停止恢复'
    compose run --rm -T --no-deps app sh -ec 'test -z "$(ls -A /app/.local/uploads)"' || fail '目标上传目录非空，已停止恢复'
    compose exec -T postgres pg_restore --no-owner --no-privileges --single-transaction \
      --exit-on-error -U honest -d honest_website < "$folder/database.dump"
    compose run --rm -T --no-deps app tar -C /app/.local/uploads --no-same-owner -xzf - < "$folder/uploads.tar.gz"
    migrate
    start_app
    ;;
  update)
    compose --profile tools build app dbtools
    backup
    compose stop app
    migrate
    start_app
    ;;
  start) start_app ;;
  check) check ;;
  status) compose --profile https ps ;;
  logs) compose --profile https logs --tail=100 ;;
  *) fail '可用命令有 init、install、https、check、status、logs、backup、restore、update 和 start' ;;
esac
