FROM node:22.23.5-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    PLAYWRIGHT_BROWSERS_PATH=/workspace/.runtime/ms-playwright \
    CODEX_HOME=/home/node/.codex \
    TZ=America/Sao_Paulo \
    PYTHONUTF8=1 \
    XDG_CONFIG_HOME=/workspace/Jornal-de-Vagas/.runtime/config \
    XDG_CACHE_HOME=/workspace/Jornal-de-Vagas/.runtime/cache

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      python3 \
      python-is-python3 \
      python3-pypdf \
      poppler-utils \
      xvfb \
      ca-certificates \
      tzdata \
      libnss3-tools \
      bubblewrap \
      git \
      openssh-client \
    && chmod u+s /usr/bin/bwrap \
    && rm -rf /var/lib/apt/lists/*

RUN npm install --global @openai/codex@0.173.0 \
    && npm cache clean --force

RUN mkdir -p \
    /workspace \
    /var/lib/jornal-de-vagas \
    /home/node/.codex \
    /home/node/.pki/nssdb \
    /home/node/.ssh \
&& chown -R node:node \
    /workspace \
    /var/lib/jornal-de-vagas \
    /home/node/.codex \
    /home/node/.pki \
    /home/node/.ssh \
&& chmod 700 /home/node/.ssh

COPY --chmod=755 entrypoint.sh /usr/local/bin/entrypoint.sh

WORKDIR /workspace

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

CMD ["node", "agent/src/main.js"]
