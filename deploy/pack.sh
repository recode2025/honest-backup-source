#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case ${1:-docker} in
  source)
    name=honest-source
    files=(.env.example eslint.config.mjs 'scripts/*.js' deploy/source.mjs)
    ;;
  docker)
    name=honest-deploy
    files=(.dockerignore Dockerfile deploy/site.sh deploy/init-db.sql
      deploy/Caddyfile deploy/compose.yaml deploy/pack.sh)
    ;;
  *) printf '用法为 bash deploy/pack.sh [source|docker]\n' >&2; exit 1 ;;
esac
mkdir -p build
git archive --format=tar.gz -o "build/$name.tar.gz" HEAD \
  .gitignore README.md ecosystem.config.js package.json package-lock.json tsconfig.json \
  next.config.ts postcss.config.mjs src messages prisma data/media.json public/media \
  'scripts/*.mjs' deploy/README.md deploy/SOURCE.md deploy/export-local.mjs deploy/local-config.mjs "${files[@]}"
printf '已打包提交 %s，文件在 build/%s.tar.gz\n' "$(git rev-parse --short HEAD)" "$name"
