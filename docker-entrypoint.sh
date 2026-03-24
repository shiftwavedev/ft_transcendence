#!/bin/sh
set -e

mkdir -p "${UPLOADS_DIR:-/data/uploads}/avatars"

cd /app/apps/backend

pnpm exec prisma migrate deploy

exec pnpm exec tsx src/main.ts
