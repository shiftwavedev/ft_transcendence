# Single-stage production build.
# Keeps pnpm available so the entrypoint can resolve workspace binaries reliably.

FROM node:20-alpine

# Build tools required by native modules (bcrypt, sharp)
RUN apk add --no-cache python3 make g++

RUN corepack enable && corepack prepare pnpm@10.28.2 --activate

WORKDIR /app

# ── Install dependencies ───────────────────────────────────────────────────────
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/ ./packages/
COPY apps/backend/package.json  ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
RUN pnpm install --frozen-lockfile

# ── Build ──────────────────────────────────────────────────────────────────────
COPY apps/backend/  ./apps/backend/
COPY apps/frontend/ ./apps/frontend/

# Build frontend SPA
RUN pnpm --filter @ft-transcendence/frontend build

# Generate Prisma client for the current platform (linux-musl)
RUN cd apps/backend && pnpm exec prisma generate

# Drop frontend source — only the built dist is needed at runtime
RUN rm -rf apps/frontend/src apps/frontend/node_modules

# ── Runtime ───────────────────────────────────────────────────────────────────
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080
ENV UPLOADS_DIR=/data/uploads
ENV FRONTEND_DIST=/app/apps/frontend/dist

EXPOSE 8080

COPY docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

CMD ["/entrypoint.sh"]
