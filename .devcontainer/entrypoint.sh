#!/usr/bin/env bash
set -euo pipefail
cd /workspace || exit 0

echo "Devcontainer: post-create script started"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Activating corepack & preparing pnpm..."
  corepack enable || true
  corepack prepare pnpm@10.28.2 --activate || true
fi

echo "Installing project dependencies (pnpm workspace)..."
if [ -f "pnpm-workspace.yaml" ]; then
  pnpm install --frozen-lockfile || pnpm install || true
else
  pnpm install || true
fi

mkdir -p .data
echo "Ensured .data/ exists (DB_PATH=${DB_PATH:-/workspace/.data/db.sqlite})"

if [ -d "apps/backend/prisma" ]; then
  echo "Generating Prisma Client..."
  (cd apps/backend && npx prisma generate) || true
fi

if [ -f "package.json" ]; then
  echo "Running prepare script (Husky)..."
  pnpm run prepare || true
fi

if [ -d ".husky" ]; then
  chmod -R +x .husky || true
fi

echo "Devcontainer: post-create script finished"
echo ""
echo "Quick commands:"
echo "  pnpm dev              # Start backend + frontend"
echo "  pnpm dev:backend      # Start backend only"
echo "  pnpm dev:frontend     # Start frontend only"
echo "  pnpm test             # Run all tests"
echo "  pnpm lint             # Lint codebase"
echo ""