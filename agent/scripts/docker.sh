#!/bin/sh
set -eu
export MSYS_NO_PATHCONV=1

AGENT_DIRECTORY=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PROJECT_DIRECTORY=$(CDPATH= cd -- "$AGENT_DIRECTORY/.." && pwd)
IMAGE=${JORNAL_IMAGE:-jornal-de-vagas:1.1.0}
CONTAINER=${JORNAL_CONTAINER:-jornal-de-vagas}
CODEX_VOLUME=${JORNAL_CODEX_VOLUME:-jornal-de-vagas_codex-home}

if [ -n "${JORNAL_RUNTIME_DIR:-}" ]; then
  DATA_DIRECTORY=$JORNAL_RUNTIME_DIR/data
  PDF_DIRECTORY=$JORNAL_RUNTIME_DIR/pdfs
  RESULTS_DIRECTORY=$JORNAL_RUNTIME_DIR/results
  ENV_FILE=$JORNAL_RUNTIME_DIR/agent.env
else
  DATA_DIRECTORY=$AGENT_DIRECTORY/data
  PDF_DIRECTORY=$PROJECT_DIRECTORY/collector/pdfs
  RESULTS_DIRECTORY=$PROJECT_DIRECTORY/collector/results
  ENV_FILE=$AGENT_DIRECTORY/.env
fi

# Mesma configuração para criar o container e executar comandos auxiliares.
container() {
  operation=$1
  shift
  docker "$operation" --init --shm-size=1g \
    --cap-add=SYS_ADMIN --cap-add=SYS_CHROOT --cap-add=SETUID \
    --cap-add=SETGID --cap-add=SYS_PTRACE \
    --security-opt=seccomp=unconfined --security-opt=apparmor=jornal-de-vagas \
    --env-file "$ENV_FILE" \
    --mount "type=bind,src=$DATA_DIRECTORY,dst=/workspace/Jornal-de-Vagas/agent/data" \
    --mount "type=bind,src=$PDF_DIRECTORY,dst=/workspace/Jornal-de-Vagas/collector/pdfs" \
    --mount "type=bind,src=$RESULTS_DIRECTORY,dst=/workspace/Jornal-de-Vagas/collector/results" \
    --mount "type=volume,src=$CODEX_VOLUME,dst=/home/node/.codex" \
    "$@"
}

case "${1:-}" in
  build)
    exec docker build --file "$AGENT_DIRECTORY/docker/Dockerfile" --tag "$IMAGE" "$PROJECT_DIRECTORY"
    ;;
  create)
    mkdir -p "$DATA_DIRECTORY" "$PDF_DIRECTORY" "$RESULTS_DIRECTORY"
    if [ "$(id -u)" -eq 0 ]; then
      chown 1000:1000 "$DATA_DIRECTORY" "$PDF_DIRECTORY" "$RESULTS_DIRECTORY"
    fi
    docker volume create "$CODEX_VOLUME" > /dev/null
    container create --name "$CONTAINER" --restart=no "$IMAGE"
    ;;
  login)
    container run --rm "$IMAGE" codex login --device-auth
    ;;
  check)
    container run --rm --network none "$IMAGE" sh -c \
      'node --version && codex --version && python3 --version && pdftotext -v && codex login status'
    ;;
  start)
    exec docker start "$CONTAINER"
    ;;
  *)
    printf 'Uso: sh agent/scripts/docker.sh {build|create|login|check|start}\n' >&2
    exit 1
    ;;
esac
