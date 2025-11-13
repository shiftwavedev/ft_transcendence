#!/usr/bin/env bash
set -euo pipefail
cd /workspace || exit 0

echo "Devcontainer: post-create script started"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Activating corepack & preparing pnpm..."
  corepack enable || true
  corepack prepare pnpm@10.22.0 --activate || true
fi

echo "Installing project dependencies (pnpm)..."
if [ -f "pnpm-workspace.yaml" ]; then
  pnpm install || true
else
  if [ -f "package.json" ]; then
    pnpm install || true
  fi
  if [ -d "backend" ] && [ -f "backend/package.json" ]; then
    (cd backend && pnpm install) || true
  fi
  if [ -d "frontend" ] && [ -f "frontend/package.json" ]; then
    (cd frontend && pnpm install) || true
  fi
  if [ -d "src/backend" ] && [ -f "src/backend/package.json" ]; then
    (cd src/backend && pnpm install) || true
  fi
  if [ -d "src/frontend" ] && [ -f "src/frontend/package.json" ]; then
    (cd src/frontend && pnpm install) || true
  fi
fi

mkdir -p .data
echo "Ensured .data/ exists (DB_PATH=${DB_PATH:-/workspace/.data/db.sqlite})"

if [ -f "package.json" ]; then
  pnpm run prepare || true
fi

if [ -d ".husky" ]; then
  chmod -R +x .husky || true
fi

echo "Devcontainer: post-create script finished"