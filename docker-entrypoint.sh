#!/bin/sh
set -e

mkdir -p "${UPLOADS_DIR:-/data/uploads}/avatars"

if [ ! -f "${UPLOADS_DIR:-/data/uploads}/avatars/default.webp" ] && [ -f "/app/apps/backend/uploads/avatars/default.webp" ]; then
  cp "/app/apps/backend/uploads/avatars/default.webp" "${UPLOADS_DIR:-/data/uploads}/avatars/default.webp"
fi

cd /app/apps/backend

pnpm exec prisma migrate deploy

exec pnpm exec tsx src/main.ts
