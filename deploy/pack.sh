#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
git archive --format=tar.gz -o build/honest-deploy.tar.gz HEAD \
  .dockerignore .gitignore Dockerfile README.md ecosystem.config.js package.json package-lock.json \
  tsconfig.json next.config.ts postcss.config.mjs src messages prisma data/media.json public/media \
  'scripts/*.mjs' deploy/README.md deploy/site.sh deploy/export-local.mjs deploy/init-db.sql \
  deploy/Caddyfile deploy/compose.yaml deploy/pack.sh
printf '已打包提交 %s，文件在 build/honest-deploy.tar.gz\n' "$(git rev-parse --short HEAD)"
