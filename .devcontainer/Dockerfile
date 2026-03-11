FROM node:22-bookworm

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    build-essential \
    sqlite3 \
    libsqlite3-dev \
    python3 \
    python3-pip \
    openssh-client \
    sudo \
    fish \
  && update-ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN chsh -s /bin/fish root || true

RUN corepack enable \
  && corepack prepare pnpm@10.28.2 --activate

WORKDIR /workspace

EXPOSE 3000 8000 9229 51212

CMD [ "sleep", "infinity" ]
