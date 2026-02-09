FROM node:22-bookworm

ARG USERNAME=vscode
ARG USER_UID=1000
ARG USER_GID=${USER_UID}

ENV DEBIAN_FRONTEND=noninteractive \
    NODE_ENV=development \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    PNPM_HOME=/home/${USERNAME}/.local/share/pnpm \
    PATH=/home/${USERNAME}/.local/share/pnpm:$PATH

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

RUN if getent group ${USER_GID} >/dev/null 2>&1; then \
      EXISTING_GROUP=$(getent group ${USER_GID} | cut -d: -f1); \
      if [ "${EXISTING_GROUP}" != "${USERNAME}" ] && [ "${EXISTING_GROUP}" != "root" ]; then \
        groupmod --gid 2000 ${EXISTING_GROUP} || true; \
      fi; \
    fi \
  && if getent passwd ${USER_UID} >/dev/null 2>&1; then \
      EXISTING_USER=$(getent passwd ${USER_UID} | cut -d: -f1); \
      if [ "${EXISTING_USER}" != "${USERNAME}" ] && [ "${EXISTING_USER}" != "root" ]; then \
        usermod --uid 2000 ${EXISTING_USER} || true; \
      fi; \
    fi \
  && groupadd --gid ${USER_GID} ${USERNAME} \
  && useradd --uid ${USER_UID} --gid ${USER_GID} --shell /bin/fish --create-home ${USERNAME} \
  && echo "${USERNAME} ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/${USERNAME} \
  && chmod 0440 /etc/sudoers.d/${USERNAME}

RUN corepack enable \
  && corepack prepare pnpm@10.28.2 --activate

RUN mkdir -p /workspace \
  && chown -R ${USERNAME}:${USERNAME} /workspace

USER ${USERNAME}

WORKDIR /workspace

RUN pnpm config set store-dir ~/.local/share/pnpm/store \
  && mkdir -p ${PNPM_HOME}

EXPOSE 3000 8000 9229 51212

CMD [ "sleep", "infinity" ]
