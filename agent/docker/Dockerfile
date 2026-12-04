FROM node:22.23.5-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    CODEX_HOME=/home/node/.codex \
    TZ=America/Sao_Paulo \
    PYTHONUTF8=1 \
    XDG_CONFIG_HOME=/workspace/Jornal-de-Vagas/.runtime/config \
    XDG_CACHE_HOME=/workspace/Jornal-de-Vagas/.runtime/cache

RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 python-is-python3 python3-pypdf poppler-utils xvfb \
      ca-certificates tzdata libnss3-tools bubblewrap \
    && chmod u+s /usr/bin/bwrap \
    && rm -rf /var/lib/apt/lists/*

RUN npm install --global @openai/codex@0.173.0

WORKDIR /workspace/Jornal-de-Vagas
COPY collector/package*.json ./collector/
COPY agent/package*.json ./agent/
RUN npm ci --prefix collector && npm ci --prefix agent \
    && cd collector && npx playwright install --with-deps chromium

COPY --chown=node:node collector/ ./collector/
COPY --chown=node:node agent/ ./agent/
COPY --chown=node:node AGENTS.md ./AGENTS.md
RUN mkdir -p agent/data collector/pdfs collector/results /home/node/.codex /home/node/.pki/nssdb \
    && chown -R node:node /workspace /home/node/.codex /home/node/.pki \
    && chmod +x agent/docker/entrypoint.sh agent/scripts/docker.sh

RUN mkdir -p .runtime/config .runtime/cache \
    && chown -R node:node .runtime

USER node
ENTRYPOINT ["/workspace/Jornal-de-Vagas/agent/docker/entrypoint.sh"]
CMD ["node", "agent/src/main.js"]
