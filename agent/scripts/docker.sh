#!/bin/sh
set -eu
export MSYS_NO_PATHCONV=1

AGENT_DIRECTORY=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PROJECT_DIRECTORY=$(CDPATH= cd -- "$AGENT_DIRECTORY/.." && pwd)

if command -v cygpath >/dev/null 2>&1; then
  AGENT_DIRECTORY=$(cygpath -m "$AGENT_DIRECTORY")
  PROJECT_DIRECTORY=$(cygpath -m "$PROJECT_DIRECTORY")
fi

IMAGE=${JORNAL_IMAGE:-jornal-de-vagas:1.1.0}
CONTAINER=${JORNAL_CONTAINER:-jornal-de-vagas}
CODE_VOLUME=${JORNAL_CODE_VOLUME:-jornal-de-vagas_code}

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

SSH_KEY=${JORNAL_SSH_KEY:-$HOME/.ssh/jornal-de-vagas}
KNOWN_HOSTS=${JORNAL_KNOWN_HOSTS:-$HOME/.ssh/known_hosts}

prepare() {
  mkdir -p "$DATA_DIRECTORY" "$PDF_DIRECTORY" "$RESULTS_DIRECTORY"

  if [ "$(id -u)" -eq 0 ]; then
    chown 1000:1000 "$DATA_DIRECTORY" "$PDF_DIRECTORY" "$RESULTS_DIRECTORY"
  fi

  docker volume create "$CODE_VOLUME" > /dev/null
}

container() {
  operation=$1
  shift

  docker "$operation" --init --shm-size=1g \
    --cap-add=SYS_ADMIN --cap-add=SYS_CHROOT --cap-add=SETUID \
    --cap-add=SETGID --cap-add=SYS_PTRACE \
    --security-opt=seccomp=unconfined \
    --security-opt=apparmor=jornal-de-vagas \
    --env-file "$ENV_FILE" \
    --mount "type=volume,src=$CODE_VOLUME,dst=/workspace" \
    --mount "type=bind,src=$DATA_DIRECTORY,dst=/var/lib/jornal-de-vagas/data" \
    --mount "type=bind,src=$PDF_DIRECTORY,dst=/var/lib/jornal-de-vagas/pdfs" \
    --mount "type=bind,src=$RESULTS_DIRECTORY,dst=/var/lib/jornal-de-vagas/results" \
    --mount "type=bind,src=$SSH_KEY,dst=/run/secrets/deploy_key,readonly" \
    --mount "type=bind,src=$KNOWN_HOSTS,dst=/run/secrets/known_hosts,readonly" \
    --env JORNAL_SSH_KEY=/run/secrets/deploy_key \
    --env JORNAL_KNOWN_HOSTS=/run/secrets/known_hosts \
    --env "JORNAL_BRANCH=${JORNAL_BRANCH:-master}" \
    "$@"
}

case "${1:-}" in
  build)
    exec docker build \
      --file "$AGENT_DIRECTORY/docker/Dockerfile" \
      --tag "$IMAGE" \
      "$AGENT_DIRECTORY/docker"
    ;;

  create)
    prepare
    container create --name "$CONTAINER" --restart=no "$IMAGE"
    ;;

  update-code)
    if [ "$(docker inspect --format '{{.State.Running}}' "$CONTAINER" 2>/dev/null || true)" = "true" ]; then
      echo "Interrompa o container antes de atualizar o código." >&2
      exit 1
    fi

    prepare
    container run --rm "$IMAGE" update-code
    ;;

  check)
    docker run --rm --network none \
      --entrypoint sh "$IMAGE" -c \
      'node --version && codex --version && python3 --version && pdftotext -v'
    ;;

  start)
    exec docker start "$CONTAINER"
    ;;

  *)
    printf 'Uso: sh agent/scripts/docker.sh {build|create|update-code|check|start}\n' >&2
    exit 1
    ;;
esac